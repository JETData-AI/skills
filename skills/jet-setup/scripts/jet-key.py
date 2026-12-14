#!/usr/bin/env python3
"""jet-key: sign a tool in to a JET Gen7 project with an access key, and keep that key safe.

An access key is made by a person in JET7 (Profile > Access keys). It is shown once. jet-key takes it at a
prompt of its own, swaps it at once for keys only this computer holds, and from then on makes the API calls
for you: your AI tool or script never sees an access key, and a key copied out of the chat no longer works.

Run it as: python3 jet-key.py <command> on macOS and Linux, python jet-key.py <command> on Windows.

Commands
  login <host> <project>      Sign in. Asks for the access key at a hidden prompt (paste it there, never in a chat
                              and never on the command line). <host> is the address of the JET server up to and
                              including its path, for example https://jet.example.com/JET.
  call <method> [name=value ...]
                              One API call; prints the server's JSON answer. name=@file reads the value from a file
                              (never a file in the key folder, never one that holds an access key).
  session                     Prints a session key (15 minutes) for a tool that must call the API itself.
  status [--refresh]          The key's name, level, end date and last use. --refresh asks the server first.
  cancel                      Cancels the key in JET (it stops working everywhere), then forgets it here.
  forget                      Forgets the key on this computer only. The key itself still works until it is
                              cancelled in JET7 (Profile > Access keys).

Which project: --host and --project, else JET_HOST and JET_PROJECT from the environment, else the .env file in
this folder (only those two lines are read), else the only key stored.

Where the key is kept: one file per host and project in ~/.jet-key (JET_KEY_HOME to choose another folder). The
folder may not be inside a project folder (a folder below your home folder with .git, .env or package.json in it,
or a home folder that is itself a git repository) or a synced folder (OneDrive, Dropbox, iCloud, Google Drive). On
Linux and macOS it must be readable by you alone (0700, files 0600: jet-key checks, and refuses a file system that
cannot keep those modes); on Windows it must be inside your user profile, whose permissions let only you, SYSTEM and
administrators read it. Never open, list or copy that folder: jet-key is the only program that needs it.

Exit codes: 0 done, 1 the server refused or answered an error, 2 wrong use, 3 access keys are switched off in this
project, 4 no usable key (ended, cancelled, wrong or none stored), 5 the server could not be reached safely,
6 the key folder is not a safe place.

Standard library only, Python 3.8 or later. HTTPS with certificate checks, always.
"""
import datetime
import getpass
import hashlib
import http.client
import json
import os
import re
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import warnings

VERSION = '1.0.0'
KEY_RE = re.compile(r'^jetak_([a-z0-9]{12})_[A-Za-z0-9_-]{43}$')
KEY_ANYWHERE = re.compile(r'jetak_[a-z0-9]{12}_[A-Za-z0-9_-]{43}')
SESSION_MARGIN = 60          # a session key is used until a minute before it ends
WAIT_AT_MOST = 120           # Retry-After up to this many seconds is waited for, once (a call: no lock held)
WAIT_UNDER_LOCK = 30         # ... and up to this many while the key is locked (a trade), well under LOCK_WAIT
LOCK_WAIT = 120              # seconds to wait for another jet-key on this computer
ENDED_CODES = {'access_key_ended', 'access_key_two_holders', 'access_key_unknown', 'access_key_not_allowed'}
RESERVED = {'method', 'project', 'session_key', 'access_key'}
SYNCED = ('onedrive', 'dropbox', 'icloud', 'icloud drive', 'iclouddrive', 'mobile documents', 'com~apple~clouddocs',
          'google drive', 'googledrive', 'my drive', 'cloudstorage')
PROJECT_MARKERS = ('.git', '.env', 'package.json')
HOME_MARKERS = ('.git',)     # at the home folder itself: a .env or package.json there is common and harmless


def _cmd():
    """How to run this very file, for the words jet-key prints: python3 on macOS and Linux, python on Windows."""
    path = os.path.abspath(__file__)
    if os.name == 'nt':
        return 'python ' + ('"%s"' % path if re.search(r'[\s&()^%!,;=]', path) else path)
    import shlex
    return 'python3 ' + shlex.quote(path)


CMD = _cmd()
CANCEL_HINT = 'If you did not end this key yourself, a copy was used: check Profile > Access keys'
# While a cancel sent from this computer has no answer, JET may already have ended the key. Shown again later, the same
# key then counts as "used by two holders", and JET sends that notice: it comes from this cancel, not from a copy.
NOTICE_FROM_CANCEL = ('JET may send you a "used by two holders" notice about this key; if it does, the notice comes from '
                      'the cancel sent from this computer, not from a copy')


class Stop(Exception):
    """Ends the command with words for the person and an exit code."""

    def __init__(self, words, code=1):
        Exception.__init__(self, words)
        self.words = words
        self.code = code


# ------------------------------------------------------------------ output that never shows a key

_SECRETS = set()


def hide(text):
    text = str(text)
    for s in sorted(_SECRETS, key=len, reverse=True):
        if s:
            text = text.replace(s, '[hidden]')
            if '/' in s:
                text = text.replace(s.replace('/', '\\/'), '[hidden]')   # as PHP's JSON writes it
    return KEY_ANYWHERE.sub('[hidden access key]', text)


def utf8_streams():
    """Output in UTF-8 whatever the console or pipe would choose (a Windows pipe is cp1252): a key name or an answer
    in Chinese or Japanese never stops jet-key. What a stream still cannot take is written as \\u escapes."""
    for s in (sys.stdout, sys.stderr):
        try:
            s.reconfigure(encoding='utf-8', errors='backslashreplace')
        except (AttributeError, ValueError, OSError):
            pass


def _write(stream, text):
    if stream is None:          # pythonw: no console at all
        return
    try:
        stream.write(text)
    except UnicodeEncodeError:
        enc = getattr(stream, 'encoding', None) or 'ascii'
        stream.write(text.encode(enc, 'backslashreplace').decode(enc, 'replace'))
    stream.flush()


def say(text=''):
    _write(sys.stderr, hide(text) + '\n')


def out(text):
    _write(sys.stdout, hide(text) + '\n')


def secret(*values):
    for v in values:
        if v:
            _SECRETS.add(str(v))


# ------------------------------------------------------------------ the key folder

def key_home_path():
    chosen = os.environ.get('JET_KEY_HOME', '').strip()
    return os.path.abspath(os.path.expanduser(chosen)) if chosen else os.path.join(os.path.expanduser('~'), '.jet-key')


def key_home():
    path = key_home_path()
    check_home(path)
    return path


def _parts(path):
    p = os.path.realpath(path)
    seen = []
    while True:
        seen.append(p)
        up = os.path.dirname(p)
        if up == p:
            return seen
        p = up


def check_home(path):
    """Refuses a key folder inside a project or a synced folder, and on Windows one outside the user profile.
    A project folder: below the home folder, one with .git, .env or package.json; the home folder itself only when it
    is a git repository (a .env or package.json at home is common and makes no project); above the home folder nothing
    is looked at. A key folder outside the home folder (Linux, macOS) is checked up to the root."""
    real = os.path.realpath(path)
    home = os.path.realpath(os.path.expanduser('~'))
    under_home = _inside(real, home)
    for folder in _parts(real):
        name = os.path.basename(folder).lower()
        if any(name == s or name.startswith(s + ' ') or name.startswith(s + '-') or name.startswith(s + '_') for s in SYNCED):
            raise Stop('The key folder %s is inside a synced folder (%s). A synced folder copies the key to other '
                       'computers and to the cloud. Choose a folder outside it with JET_KEY_HOME.' % (real, folder), 6)
    for folder in _parts(real):
        if under_home and not _inside(folder, home):
            break
        if folder == real and not os.path.isdir(folder):
            continue
        at_home = under_home and os.path.normcase(folder) == os.path.normcase(home)
        for m in (HOME_MARKERS if at_home else PROJECT_MARKERS):
            found = os.path.join(folder, m)
            if not os.path.exists(found):
                continue
            if at_home:
                words = ('Your home folder %s is a git repository (%s was found), so a key folder anywhere inside it could '
                         'end up in a commit. jet-key will not keep a key there (the key folder was %s).' % (home, found, real))
                if os.name == 'nt':
                    words += (' On Windows the key folder must be inside your home folder, so jet-key cannot keep a key on '
                              'this computer while %s is there: use the password sign-in for this project, or move that '
                              'repository out of your home folder.' % found)
                else:
                    words += (' Set JET_KEY_HOME to a folder outside %s that only you use (jet-key makes it readable by '
                              'you alone), or move that repository out of your home folder.' % home)
                raise Stop(words, 6)
            raise Stop('The key folder %s is inside a project folder: %s was found (%s). A key there can end up in a '
                       'commit, a backup or an upload. Leave JET_KEY_HOME unset to use %s, or set it to another new '
                       'folder directly in %s; or, if %s is a stray file, remove it.'
                       % (real, m, found, os.path.join(home, '.jet-key'), home, found), 6)
    for var in ('OneDrive', 'OneDriveCommercial', 'OneDriveConsumer'):
        od = os.environ.get(var, '')
        if od and _inside(real, od):
            raise Stop('The key folder %s is inside OneDrive (%s). Choose a folder outside it with JET_KEY_HOME.' % (real, od), 6)
    if os.name == 'nt':
        profile = os.environ.get('USERPROFILE') or os.path.expanduser('~')
        if not _inside(real, profile):
            raise Stop('On Windows the key folder must be inside your user profile (%s): only there do the folder '
                       'permissions keep other accounts out. %s is not.' % (profile, real), 6)


def _inside(path, folder):
    a = os.path.normcase(os.path.realpath(path))
    b = os.path.normcase(os.path.realpath(folder))
    return a == b or a.startswith(b.rstrip('\\/') + os.sep)


def secure_home(path, make=False):
    """Linux and macOS: the key folder is yours and readable by you alone (0700), checked again after setting it: a
    file system that does not keep modes (a Windows drive under WSL, many network shares) is refused."""
    if make and not os.path.isdir(path):
        os.makedirs(path, 0o700)
    if os.name == 'nt' or not os.path.isdir(path):
        return
    st = os.stat(path)
    if st.st_uid != os.getuid():
        raise Stop('The key folder %s belongs to another account. Use a folder of your own.' % path, 6)
    if st.st_mode & 0o077:
        try:
            os.chmod(path, 0o700)
        except OSError:
            pass
        if os.stat(path).st_mode & 0o077:
            raise Stop('The key folder %s cannot be made readable by you alone: its file system does not keep '
                       'permissions (for example a Windows drive seen from WSL, or a network share). Set JET_KEY_HOME '
                       'to a folder on a local file system of this computer.' % path, 6)


def info_of(st):
    i = (st or {}).get('key_info')
    return i if isinstance(i, dict) else {}


def no_key_words(store):
    return 'No key is stored for %s at %s. Run: %s login %s %s' % (store.project, store.host, CMD, store.host, store.project)


def store_name(host, project):
    u = urllib.parse.urlsplit(host)
    tag = re.sub(r'[^a-z0-9.-]+', '-', (u.netloc + u.path).lower()).strip('-')[:60]
    digest = hashlib.sha256(('%s\n%s' % (host, project.lower())).encode('utf-8')).hexdigest()[:10]
    return '%s__%s__%s' % (tag, re.sub(r'[^a-z0-9_-]+', '-', project.lower())[:40], digest)


class Store:
    """The key file of one host and project, and its lock."""

    def __init__(self, home, host, project):
        self.home = home
        self.host = host
        self.project = project
        base = os.path.join(home, store_name(host, project))
        self.path = base + '.json'
        self.lock_path = base + '.lock'

    def exists(self):
        return os.path.exists(self.path)

    def damaged(self):
        return ('The key file %s cannot be read. Run: %s forget --host %s --project %s (it removes the file), then '
                'make a new key in JET7 and log in again.' % (self.path, CMD, self.host, self.project))

    def load(self):
        try:
            with open(self.path, encoding='utf-8') as f:
                st = json.load(f)
        except FileNotFoundError:
            return None
        except (ValueError, OSError):
            raise Stop(self.damaged(), 4)
        if not isinstance(st, dict) or not isinstance(st.get('key'), str) or not KEY_RE.match(st['key']):
            raise Stop(self.damaged(), 4)
        secret(st.get('key'), st.get('shown'), st.get('session_key'))
        return st

    def save(self, st):
        """Writes the whole file at once (a new file, then one rename): a crash leaves the old file or the new one."""
        secret(st.get('key'), st.get('shown'), st.get('session_key'))
        st['saved_at'] = int(time.time())
        data = json.dumps(st, indent=1, sort_keys=True).encode('utf-8')
        tmp = '%s.%d.tmp' % (self.path, os.getpid())
        try:
            fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC | getattr(os, 'O_BINARY', 0), 0o600)
            try:
                os.write(fd, data)
                os.fsync(fd)
            finally:
                os.close(fd)
            if os.name != 'nt':
                os.chmod(tmp, 0o600)
            for attempt in range(50):
                try:
                    os.replace(tmp, self.path)
                    break
                except PermissionError:   # Windows: a virus scanner or indexer has the file open for a moment
                    if attempt == 49:
                        raise
                    time.sleep(0.1)
        except BaseException:
            try:
                os.remove(tmp)            # never a stray copy of a key
            except OSError:
                pass
            raise
        if os.name != 'nt':
            dfd = os.open(self.home, os.O_RDONLY)
            try:
                os.fsync(dfd)
            finally:
                os.close(dfd)
            if os.stat(self.path).st_mode & 0o077:      # checked again; the folder (0700, checked) keeps others out
                os.chmod(self.path, 0o600)
                if os.stat(self.path).st_mode & 0o077:
                    say('Note: the key file %s could not be set to 0600; its folder (0700) still keeps other accounts '
                        'out.' % self.path)

    def remove(self):
        """Removes the key file and any copy a crash left behind (<file>.<pid>.tmp). The lock file stays."""
        import glob
        for p in [self.path] + glob.glob(glob.escape(self.path) + '.*.tmp'):
            try:
                os.remove(p)
            except FileNotFoundError:
                pass

    def lock(self):
        if not os.path.isdir(self.home):
            raise Stop(no_key_words(self), 4)       # no folder, no key: never a lock file in a folder that is not there
        return KeyLock(self.lock_path)


class KeyLock:
    """One jet-key at a time per key file, across processes. The operating system lets go of it when a process ends,
    even one that crashed. The lock file itself is never removed (removing it would let two processes lock two files)."""

    def __init__(self, path):
        self.path = path
        self.fd = None

    def __enter__(self):
        self.fd = os.open(self.path, os.O_RDWR | os.O_CREAT, 0o600)
        end = time.time() + LOCK_WAIT
        told = False
        while True:
            try:
                if os.name == 'nt':
                    import msvcrt
                    os.lseek(self.fd, 0, 0)
                    msvcrt.locking(self.fd, msvcrt.LK_NBLCK, 1)
                else:
                    import fcntl
                    fcntl.flock(self.fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
                return self
            except OSError:
                if time.time() > end:
                    os.close(self.fd)
                    raise Stop('Another jet-key on this computer has held the key for over %d seconds. '
                               'Try again when it is done.' % LOCK_WAIT, 1)
                if not told and time.time() > end - LOCK_WAIT + 3:
                    say('Waiting for another jet-key on this computer to finish...')
                    told = True
                time.sleep(0.05)

    def __exit__(self, *exc):
        try:
            if os.name == 'nt':
                import msvcrt
                os.lseek(self.fd, 0, 0)
                msvcrt.locking(self.fd, msvcrt.LK_UNLCK, 1)
            else:
                import fcntl
                fcntl.flock(self.fd, fcntl.LOCK_UN)
        finally:
            os.close(self.fd)
            self.fd = None
        return False


# ------------------------------------------------------------------ the server

def norm_host(host):
    host = (host or '').strip().rstrip('/')
    if not host:
        raise Stop('Say which server: the address up to and including its path, for example https://jet.example.com/JET.', 2)
    if '://' not in host:
        host = 'https://' + host
    u = urllib.parse.urlsplit(host)
    if u.scheme.lower() != 'https':
        raise Stop('jet-key talks to a server over HTTPS only (with its certificate checked). %s is not an https address.' % host, 2)
    if not u.netloc or u.query or u.fragment or '@' in u.netloc:
        raise Stop('%s is not a server address. Give the address up to and including its path, for example '
                   'https://jet.example.com/JET.' % host, 2)
    return 'https://' + u.netloc.lower() + u.path.rstrip('/')


class Answer:
    def __init__(self, http, headers, body):
        self.http = http
        self.headers = headers
        self.body = body
        self.retried = False
        try:
            self.json = json.loads(body)
        except ValueError:
            self.json = None
        if not isinstance(self.json, dict):
            self.json = None if self.json is None else {'answer': self.json}

    def get(self, name, default=None):
        return self.json.get(name, default) if self.json else default

    @property
    def code(self):
        return str(self.get('code') or '')

    @property
    def ok(self):
        return self.json is not None and self.get('status') == 'success'

    def retry_after(self):
        v = (self.headers.get('retry-after') or '').strip()
        if not v and self.json and str(self.get('retry_after', '')).isdigit():
            v = str(self.get('retry_after'))
        if v.isdigit():
            return int(v)
        if v:
            try:
                from email.utils import parsedate_to_datetime
                return max(1, int(parsedate_to_datetime(v).timestamp() - time.time()))
            except (TypeError, ValueError):
                pass
        return None


class NoAnswer(Exception):
    """The request may or may not have reached the server; no answer came back."""


def post(host, params, timeout=60):
    """One POST to {host}/api_v3/api.php with the parameters in the body. Certificates are always checked."""
    ctx = ssl.create_default_context()
    ctx.check_hostname = True
    ctx.verify_mode = ssl.CERT_REQUIRED
    data = urllib.parse.urlencode(params).encode('utf-8')
    req = urllib.request.Request(host + '/api_v3/api.php', data=data, method='POST')
    req.add_header('Content-Type', 'application/x-www-form-urlencoded')
    req.add_header('Accept', 'application/json')
    req.add_header('User-Agent', 'jet-key/' + VERSION)
    try:
        r = urllib.request.urlopen(req, timeout=timeout, context=ctx)
        status, hdrs, body = r.status, r.headers, r.read()
    except urllib.error.HTTPError as e:
        status, hdrs, body = e.code, e.headers, e.read()
    except urllib.error.URLError as e:
        if isinstance(e.reason, ssl.SSLError) or isinstance(e.reason, ssl.CertificateError):
            raise Stop('The server at %s did not prove who it is (%s). jet-key never talks to a server whose '
                       'certificate fails the check.' % (host, e.reason), 5)
        raise NoAnswer(str(e.reason))
    except ssl.SSLError as e:
        raise Stop('The connection to %s was not safe (%s). jet-key stopped.' % (host, e), 5)
    except (OSError, ValueError, http.client.HTTPException) as e:   # timeouts, resets, a cut connection, an answer cut short
        raise NoAnswer(str(e) or e.__class__.__name__)
    headers = {k.lower(): v for k, v in hdrs.items()}
    return Answer(status, headers, body.decode('utf-8', 'replace'))


# ------------------------------------------------------------------ trading a key (always under the lock)

def ended(store, words, forget=True):
    if forget:
        store.remove()
    return Stop('%s\nThis key no longer works, so jet-key has forgotten it.\nMake a new key in JET7 (Profile > Access '
                'keys), then run: %s login %s %s' % (words, CMD, store.host, store.project), 4)


def refusal_words(a):
    msg = str(a.get('message') or '').strip()
    return msg or ('The server answered %s.' % (a.code or ('HTTP %s' % a.http)))


def self_cancelled(a):
    """The key was cancelled by its person (in JET7, or with the key itself): the words JET answers for that ending."""
    return a.code == 'access_key_ended' and refusal_words(a).startswith('This key was cancelled on ')


def ended_words(st, a):
    """The server's words for a key that ended, and, when the person's own cancel ended it and this computer did not
    send that cancel, that a copy was used (a copy of the key file can cancel the key with the key itself)."""
    w = refusal_words(a)
    if self_cancelled(a):
        if st and st.get('cancel_sent_at'):
            return w + '\nA cancel sent from this computer earlier got no answer; it had gone through. ' + NOTICE_FROM_CANCEL + '.'
        return w + '\n' + CANCEL_HINT + '.'
    return w


def trade_locked(store, st, cancel=False):
    """Shows the key held to the door (accessKeySession) and saves what comes back BEFORE anything uses it.
    Only ever called with the lock held. Answers (new store, answer); answer.retried: an earlier try got no answer."""
    params = {'method': 'accessKeySession', 'project': store.project, 'access_key': st['key']}
    if cancel:
        params['cancel'] = '1'
    tried_wait = False
    while True:
        a = None
        for attempt in range(3):
            try:
                a = post(store.host, params, timeout=30)
                a.retried = attempt > 0
                break
            except NoAnswer as e:
                # A lost answer: JET may have taken the key and handed out a next key that never arrived. Showing the
                # same key again within 5 minutes is a retry that JET does not count, so try again now, still locked.
                if attempt == 2:
                    if cancel:
                        raise Stop('No answer from %s (%s). The cancel may or may not have reached JET. The key is kept '
                                   'here; run "%s cancel" again when the server answers. If the cancel did reach JET: %s.'
                                   % (store.host, e, CMD, NOTICE_FROM_CANCEL), 5)
                    raise Stop('No answer from %s (%s). Nothing changed on this computer; the key is kept and '
                               'works when the server answers again.' % (store.host, e), 5)
                time.sleep(2 + 3 * attempt)
        if a.json is None:
            raise Stop('The server at %s did not answer as JET does (HTTP %s). Check the address: it ends with the '
                       'path, for example https://jet.example.com/JET.' % (store.host, a.http), 5)
        if a.ok and a.get('access_key') and a.get('session_key'):
            new = dict(st)
            new.pop('cancel_sent_at', None)     # the key works: no cancel of it went through
            new.update({'key': a.get('access_key'), 'shown': st['key'], 'session_key': a.get('session_key'),
                        'session_until': int(time.time()) + min(int(a.get('expires_in') or 900), 900),
                        'key_info': a.get('key') if isinstance(a.get('key'), dict) else info_of(st),
                        'last_trade_at': int(time.time()), 'trades': int(st.get('trades') or 0) + 1})
            secret(new['key'], new['session_key'])
            store.save(new)
            return new, a
        if a.ok:
            return st, a        # a cancel that worked: no keys in the answer
        if a.http == 429 or a.code in ('too_many_attempts', 'access_key_rate'):
            # waited here only briefly: the key is locked, and another jet-key waits at most LOCK_WAIT for it
            wait = a.retry_after()
            if wait is not None and wait <= WAIT_UNDER_LOCK and not tried_wait:
                say('The server asked to wait %d seconds. Waiting...' % wait)
                time.sleep(wait)
                tried_wait = True
                continue
            raise Stop('%s The server asked to wait %s seconds before the next try.' % (refusal_words(a), wait if wait is not None else 'some'), 1)
        return st, a


def check_trade_answer(store, a, at_login=False, st=None, cancel=False):
    """Turns a refused trade into words and the right exit; a key that ended is forgotten."""
    if a.ok:
        return
    c = a.code
    if c == 'access_keys_off':
        if at_login:
            store.remove()
        if cancel:
            raise Stop('%s\nWhile access keys are off the key does not work, and it cannot be cancelled from here; '
                       'jet-key keeps it. To end it for good, cancel it in JET7 (Profile > Access keys), then run: %s '
                       'forget' % (refusal_words(a), CMD), 3)
        raise Stop('%s\nUse a password sign-in for this project instead, or ask a project admin.' % refusal_words(a), 3)
    if c == 'access_key_two_holders':
        raise ended(store, 'JET saw this key used from two places: a copy of it was used after jet-key had already '
                           'swapped it. JET cancelled the key to be safe. (%s)' % refusal_words(a))
    if c in ENDED_CODES or a.get('key_state') == 'ended':
        raise ended(store, ended_words(st, a))
    if c == 'access_key_wrong':
        if at_login:
            store.remove()
            raise Stop('This access key is not right. Copy the whole key from JET7 (it starts with jetak_) and run '
                       'login again. If it was shown more than once to anyone, cancel it in JET7 and make a new one.', 4)
        raise ended(store, 'JET does not know the key stored here (%s).' % refusal_words(a))
    if c == 'access_key_address':
        raise Stop('%s\nThis key works only from the addresses listed for it in JET7.' % refusal_words(a), 1)
    raise Stop(refusal_words(a), 1)


def fresh_session(store, stale=None, force=False):
    """A session key: the stored one while it has more than a minute left, else a new one from a trade."""
    if not store.exists():
        raise Stop(no_key_words(store), 4)
    with store.lock():
        st = store.load()
        if st is None:
            raise Stop(no_key_words(store), 4)
        sk = st.get('session_key') or ''
        good = sk and int(st.get('session_until') or 0) - SESSION_MARGIN > time.time()
        if good and not force and sk != stale:
            return st, sk
        if good and stale and sk != stale:
            return st, sk       # another jet-key traded while this one waited for the lock
        new, a = trade_locked(store, st)
        check_trade_answer(store, a, st=st)
        return new, new['session_key']


# ------------------------------------------------------------------ choosing the project

def env_file_values():
    vals = {}
    try:
        with open('.env', encoding='utf-8') as f:
            for line in f:
                m = re.match(r'^\s*(?:export\s+)?(JET_HOST|JET_PROJECT)\s*=\s*(.*?)\s*$', line)
                if m:
                    v = m.group(2)
                    if len(v) >= 2 and v[0] == v[-1] and v[0] in '"\'':
                        v = v[1:-1]
                    vals[m.group(1)] = v
    except (OSError, UnicodeDecodeError):
        pass
    return vals


def pick_store(opts):
    home = key_home()
    secure_home(home)
    host, project = opts.get('host'), opts.get('project')
    if not host or not project:
        envf = env_file_values()
        host = host or os.environ.get('JET_HOST') or envf.get('JET_HOST')
        project = project or os.environ.get('JET_PROJECT') or envf.get('JET_PROJECT')
    if host and project:
        return Store(home, norm_host(host), project.strip())
    found, damaged = [], []
    if os.path.isdir(home):
        for f in sorted(os.listdir(home)):
            if f.endswith('.json'):
                try:
                    with open(os.path.join(home, f), encoding='utf-8') as fh:
                        st = json.load(fh)
                except (OSError, ValueError):
                    st = None
                if isinstance(st, dict) and isinstance(st.get('host'), str) and isinstance(st.get('project'), str) and st['host'] and st['project']:
                    secret(st.get('key'), st.get('shown'), st.get('session_key'))
                    found.append((st['host'], st['project']))
                else:
                    damaged.append(os.path.join(home, f))
    if len(found) == 1:
        return Store(home, found[0][0], found[0][1])
    if not found and damaged:
        raise Stop('The key file %s cannot be read, so jet-key cannot tell its project. Run: %s forget --host <host> '
                   '--project <project> with the server and project it was for, or delete the file.' % (damaged[0], CMD), 4)
    if not found:
        raise Stop('No key is stored on this computer. Run: %s login <host> <project>' % CMD, 4)
    raise Stop('Keys are stored for more than one project. Say which with --host and --project:\n'
               + '\n'.join('  --host %s --project %s' % f for f in found), 2)


# ------------------------------------------------------------------ the commands

def login(host, project, key=None, prompt=True):
    """Signs in. The key comes from a hidden prompt on the terminal; tests call this with key= instead of argv."""
    host = norm_host(host)
    project = (project or '').strip()
    if not project:
        raise Stop('Say which project: %s login <host> <project>' % CMD, 2)
    home = key_home()
    store = Store(home, host, project)
    if store.exists():
        raise Stop('A key is already stored for %s at %s. To use another key, run "%s cancel" (or "forget") first, '
                   'then log in again. If an earlier sign-in was cut short, "%s status --refresh" finishes it.'
                   % (project, host, CMD, CMD), 2)
    if key is None:
        if not prompt or sys.stdin is None or not sys.stdin.isatty():
            raise Stop('Paste the key at the prompt in a terminal of your own: run "%s login %s %s" there. jet-key '
                       'does not read a key from a pipe, a file, a variable or the command line. (In Git Bash on '
                       'Windows, start it as "winpty %s login ...", or use PowerShell.)' % (CMD, host, project, CMD), 2)
        with warnings.catch_warnings():
            warnings.simplefilter('error', getpass.GetPassWarning)   # never a prompt that shows what is typed
            try:
                key = getpass.getpass('Paste the access key from JET7 (it does not show as you paste), then press Enter: ')
            except getpass.GetPassWarning:
                raise Stop('This terminal cannot hide what is typed, so jet-key will not ask for the key here. Use '
                           'another terminal (PowerShell, Terminal, or "winpty %s ..." in Git Bash).' % CMD, 2)
    key = (key or '').strip()
    secret(key)
    if not KEY_RE.match(key):
        raise Stop('That is not an access key. A key from JET7 starts with jetak_ and has 62 characters. Copy it '
                   'again from JET7 (it is shown once; if it is gone, make a new one).', 2)
    secure_home(home, make=True)
    with store.lock():
        if store.exists():
            raise Stop('A key was stored for this project a moment ago by another jet-key. Nothing changed.', 2)
        st = {'v': 1, 'host': host, 'project': project, 'key': key, 'shown': '', 'session_key': '', 'session_until': 0,
              'key_info': {}, 'made_by': 'jet-key ' + VERSION, 'trades': 0}
        store.save(st)          # the pasted key is kept until JET has taken the next one
        try:
            st, a = trade_locked(store, st)
            check_trade_answer(store, a, at_login=True)
        except Stop as e:
            store.remove()      # nothing usable is stored; the pasted key still works for the next try
            if e.code == 5:
                e.words += '\nNothing is stored. Run login again when the server answers; the key you pasted still works.'
            raise
        try:                    # the second trade: after it the key that was pasted is a replaced key in JET
            st, a = trade_locked(store, st)
            check_trade_answer(store, a)
        except Stop as e:
            if e.code == 5 and store.exists():
                e.words += ('\nThe sign-in did not finish. The key is kept here; run "%s status --refresh" when the '
                            'server answers.' % CMD)
            raise
    info = info_of(st)
    say('Signed in to %s at %s with the key "%s" (level %s, ends %s).' % (project, host, info.get('name', '?'), info.get('level', '?'), fmt_day(info.get('end_at'))))
    say('The key you pasted no longer works anywhere: jet-key swapped it twice. If a copy of it is used, JET '
        'cancels the key and tells you. Remove it from wherever you pasted it from.')
    say('Calls now go through jet-key, for example: %s call getForms' % CMD)
    return 0


def fmt_day(epoch):
    try:
        return datetime.datetime.fromtimestamp(int(epoch)).strftime('%d %b %Y')
    except (TypeError, ValueError, OSError, OverflowError):
        return '?'


def fmt_time(epoch):
    try:
        return datetime.datetime.fromtimestamp(int(epoch)).strftime('%d %b %Y %H:%M')
    except (TypeError, ValueError, OSError, OverflowError):
        return 'never'


def read_params(items):
    params = {}
    for item in items:
        if '=' not in item:
            raise Stop('Parameters are name=value (or name=@file to read the value from a file): %s' % item, 2)
        name, value = item.split('=', 1)
        name = name.strip()
        if not re.match(r'^[A-Za-z_][A-Za-z0-9_\[\]]*$', name):
            raise Stop('"%s" is not a parameter name.' % name, 2)
        if name in RESERVED:
            raise Stop('jet-key sets %s itself; leave it out.' % name, 2)
        if value.startswith('@'):
            path = value[1:]
            kh = key_home_path()
            if _inside(path, kh):
                raise Stop('jet-key does not send a file from its key folder (%s): the key file must never leave this '
                           'computer.' % kh, 2)
            try:
                with open(path, encoding='utf-8') as f:
                    value = f.read()
            except OSError as e:
                raise Stop('Cannot read %s: %s' % (path, e.strerror), 2)
            except UnicodeDecodeError:
                raise Stop('Cannot read %s: it is not UTF-8 text.' % path, 2)
            if KEY_ANYWHERE.search(value):
                raise Stop('%s holds an access key. jet-key never sends an access key in a call. If that key was '
                           'written there by mistake, treat it as seen by others: cancel it in JET7 (Profile > Access '
                           'keys) and make a new one.' % path, 2)
        params[name] = value
    return params


def cmd_call(opts, method, items):
    if not re.match(r'^[A-Za-z][A-Za-z0-9_]*$', method or ''):
        raise Stop('Say which API method to call, for example: %s call getForms' % CMD, 2)
    if method in ('accessKeySession', 'authenticate'):
        raise Stop('jet-key does the sign-in itself: use "login", "status --refresh" or "cancel".', 2)
    params = read_params(items)
    store = pick_store(opts)
    st, sk = fresh_session(store)
    renewed = waited = False
    while True:
        body = dict(params)
        body.update({'method': method, 'project': store.project, 'session_key': sk})
        try:
            a = post(store.host, body)
        except NoAnswer as e:
            raise Stop('No answer from %s (%s). The call may or may not have been done; check before you repeat '
                       'a change.' % (store.host, e), 5)
        if a.code == 'access_session_ended' and not renewed:
            renewed = True
            st, sk = fresh_session(store, stale=sk, force=True)
            continue
        if (a.http == 429 or a.code == 'access_key_rate') and not waited:
            wait = a.retry_after()
            if wait is not None and wait <= WAIT_AT_MOST:
                say('The server asked to wait %d seconds. Waiting...' % wait)
                time.sleep(wait)
                waited = True
                continue
        break
    if a.json is None:
        out(a.body)
        raise Stop('The answer was not JSON (HTTP %s).' % a.http, 1)
    out(a.body.strip())
    if a.ok:
        return 0
    c = a.code
    if c in ENDED_CODES or a.get('key_state') == 'ended':
        raise ended(store, ended_words(st, a))
    if c == 'access_keys_off':
        raise Stop(refusal_words(a), 3)
    hints = {
        'access_key_level': 'The key is not allowed to do this at its level. A person can do it in JET7, or make a key at a higher level when one exists.',
        'access_key_closed': 'Access keys can never do this. A person does it in JET7.',
        'access_key_no_class': 'This method is not open to access keys.',
        'access_key_address': 'This key works only from the addresses listed for it in JET7.',
        'access_key_rate': 'Too many calls: wait the seconds the server named, then try again.',
        'access_session_ended': 'The session ended again right after a new one was made. Check this computer\'s clock.',
    }
    if c in hints:
        say(refusal_words(a) + '\n' + hints[c])
    return 1


def cmd_session(opts):
    store = pick_store(opts)
    st, sk = fresh_session(store)
    left = int(st.get('session_until') or 0) - int(time.time())
    say('A session key for %s, good for about %d more minutes. Use it only in the tool that asked for it, and never '
        'print it where a chat or a log keeps it.' % (store.project, max(0, left - SESSION_MARGIN) // 60))
    _write(sys.stdout, sk + '\n')    # printed as is: this command exists to hand a session key over
    return 0


def cmd_status(opts, refresh=False):
    store = pick_store(opts)
    if refresh:
        st, sk = fresh_session(store, force=True)
    else:
        if not store.exists():
            raise Stop(no_key_words(store), 4)
        with store.lock():
            st = store.load()
        if st is None:
            raise Stop(no_key_words(store), 4)
    info = info_of(st)
    left = int(st.get('session_until') or 0) - int(time.time())
    lines = [
        'Project:      %s' % st.get('project'),
        'Server:       %s' % st.get('host'),
        'Key:          %s (%s)' % (info.get('name', '?'), info.get('public_id', '?')),
        'Level:        %s' % info.get('level', '?'),
        'Ends:         %s' % fmt_day(info.get('end_at')),
        'Last swap:    %s%s' % (fmt_time(st.get('last_trade_at')), ' (just now)' if refresh else ' (from the last answer; --refresh asks the server)'),
        'Session key:  %s' % ('good for about %d more minutes' % (left // 60) if left > SESSION_MARGIN else 'none in hand (the next call makes one)'),
        'Key file:     %s' % store.path,
    ]
    if st.get('cancel_sent_at'):
        lines.append('Cancel:       sent from this computer on %s and got no answer; run "%s cancel" again. %s.'
                     % (fmt_time(st.get('cancel_sent_at')), CMD, NOTICE_FROM_CANCEL))
    out('\n'.join(lines))
    return 0


def cmd_cancel(opts):
    store = pick_store(opts)
    if not store.exists():
        raise Stop(no_key_words(store), 4)
    with store.lock():
        st = store.load()
        if st is None:
            raise Stop(no_key_words(store), 4)
        name = info_of(st).get('name', '?')
        sent_before = bool(st.get('cancel_sent_at'))
        st = dict(st)
        st['cancel_sent_at'] = int(time.time())   # kept if no answer comes: a later "cancelled" is this cancel's
        store.save(st)

        def unmark():                             # a plain answer came: this cancel did not end the key
            if not sent_before:
                st.pop('cancel_sent_at', None)
                store.save(st)
        try:
            new, a = trade_locked(store, st, cancel=True)
        except Stop as e:
            if e.code != 5:
                unmark()
            raise
        if a.ok and a.get('cancelled') is True and not a.get('access_key'):
            store.remove()
            say('The key "%s" is cancelled in JET: it no longer works anywhere. jet-key has forgotten it.' % name)
            return 0
        if a.ok and a.get('access_key'):
            # A server that does not know cancel=1 yet traded the key instead; trade_locked saved the answer, so the
            # key keeps working here and nothing is stranded.
            raise Stop('This server cannot cancel a key from a tool yet, so the key still works. Cancel it in JET7: '
                       'Profile > Access keys > "%s" > Cancel. Then run: %s forget' % (name, CMD), 1)
        if self_cancelled(a) and sent_before:
            store.remove()
            say('The key "%s" is cancelled in JET: it no longer works anywhere. The cancel sent earlier from this computer, '
                'which got no answer, had gone through. %s. jet-key has forgotten it.' % (name, NOTICE_FROM_CANCEL))
            return 0
        if self_cancelled(a) and a.retried:
            # The first try got no answer and the next one says "cancelled": this cancel, or an earlier one (in JET7, or
            # with a copy of the key), ended the key; the answer cannot tell which.
            store.remove()
            say('The key "%s" is cancelled in JET: it no longer works anywhere. The first answer was lost on the way, so '
                'jet-key cannot tell whether this cancel or an earlier one ended the key; if it was not this cancel and you '
                'did not cancel the key in JET7, a copy was used: check Profile > Access keys. jet-key has forgotten it.' % name)
            return 0
        if a.code in ENDED_CODES or a.get('key_state') == 'ended':
            store.remove()
            say('%s\nThe key had already ended. jet-key has forgotten it.' % ended_words(None, a))
            return 0
        unmark()
        check_trade_answer(store, a, st=st, cancel=True)
        raise Stop(refusal_words(a), 1)


def cmd_forget(opts):
    store = pick_store(opts)
    if not store.exists():
        raise Stop('No key is stored for %s at %s.' % (store.project, store.host), 4)
    name = '?'
    with store.lock():
        try:
            name = info_of(store.load()).get('name', '?')
        except Stop:
            pass                # a key file that cannot be read is removed all the same
        store.remove()
    say('Forgotten on this computer. The key "%s" STILL WORKS until it is cancelled: open JET7, Profile > Access '
        'keys, and cancel it there. (Next time, "%s cancel" does both.)' % (name, CMD))
    return 0


USAGE = __doc__


def parse(argv):
    opts, rest = {}, []
    i = 0
    while i < len(argv):
        a = argv[i]
        if a in ('-h', '--help') or (a == 'help' and not rest):    # "help" only as the command itself
            opts['help'] = True
        elif a == '--version':
            opts['version'] = True
        elif a in ('--host', '--project'):
            if i + 1 >= len(argv):
                raise Stop('%s needs a value.' % a, 2)
            opts[a[2:]] = argv[i + 1]
            i += 1
        elif a.startswith('--host=') or a.startswith('--project='):
            k, v = a[2:].split('=', 1)
            opts[k] = v
        elif a == '--refresh':
            opts['refresh'] = True
        else:
            rest.append(a)
        i += 1
    return opts, rest


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    utf8_streams()
    try:
        if any(KEY_ANYWHERE.search(a) for a in argv):
            raise Stop('An access key was given on the command line. jet-key never takes a key there: a command line '
                       'is kept in your shell history and is visible to other programs. Treat that key as seen by '
                       'others: cancel it in JET7 (Profile > Access keys) and make a new one, then run "%s login '
                       '<host> <project>" and paste it at the prompt.' % CMD, 2)
        opts, rest = parse(argv)
        if opts.get('version'):
            out('jet-key ' + VERSION)
            return 0
        if opts.get('help') or not rest:
            out(USAGE)
            return 0 if opts.get('help') else 2
        cmd, args = rest[0], rest[1:]
        if opts.get('refresh') and cmd != 'status':
            raise Stop('--refresh goes with status only: %s status --refresh' % CMD, 2)
        if cmd == 'login':
            if len(args) != 2:
                raise Stop('Use: %s login <host> <project>   (the key is asked for at a prompt)' % CMD, 2)
            return login(args[0], args[1])
        if cmd == 'call':
            if not args:
                raise Stop('Use: %s call <method> [name=value ...]' % CMD, 2)
            return cmd_call(opts, args[0], args[1:])
        if cmd == 'session' and not args:
            return cmd_session(opts)
        if cmd == 'status' and not args:
            return cmd_status(opts, refresh=bool(opts.get('refresh')))
        if cmd == 'cancel' and not args:
            return cmd_cancel(opts)
        if cmd == 'forget' and not args:
            return cmd_forget(opts)
        raise Stop('Unknown command "%s". Run: %s --help' % (' '.join(rest), CMD), 2)
    except Stop as e:
        say(e.words)
        return e.code
    except KeyboardInterrupt:
        say('Stopped.')
        return 1
    except Exception as e:   # never a traceback with a key in it
        say('jet-key stopped on an unexpected problem: %s: %s' % (e.__class__.__name__, e))
        return 1


if __name__ == '__main__':
    sys.exit(main())
