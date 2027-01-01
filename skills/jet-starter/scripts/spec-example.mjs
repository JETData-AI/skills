/* Example spec: a customer complaints tracker. Copy this file, rename it, change it to the app you want.
   A field is [name, label, type, options?, extras?]
     name     letters, digits and _ ; used in the data (never shown). Not allowed: Description, id, id_row, owner
     label    what people see
     type     text, textarea, numeric, currency, email, url, date, datetime, dropdownprepopulated, file
     options  the list for a dropdownprepopulated (no commas inside an option)
     extras   { req: 1 } makes the page insist on a value
   Dates are written "YYYY/MM/DD" (date) or "YYYY/MM/DD HH:MM" (datetime). */
const STATUS = ['New', 'Investigating', 'Waiting for Customer', 'Resolved', 'Rejected'];
const CATEGORY = ['Product quality', 'Late delivery', 'Billing', 'Service', 'Other'];
const SEVERITY = ['Low', 'Medium', 'High'];
const ACTIONS = ['Received', 'Called customer', 'Investigated', 'Replacement sent', 'Refund issued', 'Closed'];
const INDUSTRY = ['Retail', 'Food and beverage', 'Logistics', 'Manufacturing', 'Healthcare'];

/* Fixed-seed random numbers: the same sample data on every run. Keep these helpers as they are.
   For anything that must come out as an exact share (overdue, a rare ending), do not use chance:
   use the record number, for example `i % 9 === 0` for one record in nine. */
let _s = 20260101;
const rnd = () => { _s = (_s + 0x6D2B79F5) | 0; let t = Math.imul(_s ^ (_s >>> 15), 1 | _s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];             // one item of a list
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));       // a whole number from a to b
const pad = (n) => String(n).padStart(2, '0');
const stamp = (d) => d.getFullYear() + '/' + pad(d.getMonth() + 1) + '/' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());

export default {
  group: 'Customer Care',                                   // the app's name in the JET menu
  dashboard: { name: 'Customer Care Dashboard', title: 'Customer Care' },   // the name must contain "Dashboard"
  forms: [
    {
      key: 'cmp',                              // a short id used only inside this file (in refs and in seed)
      name: 'Complaints',                      // the form's name in the menu; must differ from the app's name
      one: 'Complaint', plural: 'complaints',  // how the pages say one record and many
      icon: 'support_agent',                   // optional menu icon, a Material Symbols name (assignment, inventory_2, groups, build, local_shipping, event ...); leave it out if unsure
      fields: [
        ['Code', 'Complaint No', 'text', null, { req: 1 }],
        ['Title', 'Summary', 'text', null, { req: 1 }],
        ['Customer', 'Customer ID', 'text', null, { req: 1 }],
        ['Category', 'Category', 'dropdownprepopulated', CATEGORY],
        ['Severity', 'Severity', 'dropdownprepopulated', SEVERITY],
        ['Status', 'Status', 'dropdownprepopulated', STATUS],
        ['Assigned_To', 'Assigned To', 'text'],
        ['Refund', 'Refund (USD)', 'currency'],
        ['Received_At', 'Received', 'datetime'],
        ['Due_At', 'Resolve By', 'datetime'],
        ['Details', 'Details', 'textarea'],
      ],
      code: 'Code', title: 'Title',            // the two fields that identify a record
      status: 'Status',                        // the life-cycle field (optional)
      done: ['Resolved'],                      // statuses that mean finished well (green)
      bad: ['Rejected'],                       // statuses that mean finished badly (red)
      warn: ['Waiting for Customer'],          // statuses worth a second look (amber)
      due: 'Due_At',                           // open records past this date count as overdue (optional)
      date: 'Received_At',                     // when the record started; newest first (optional)
      amount: 'Refund',                        // a money or number field to total (optional)
      bars: ['Status', 'Category', 'Severity'],                    // one bar chart per field
      cols: ['Code', 'Title', 'Customer', 'Category', 'Severity', 'Status', 'Due_At'],   // table columns
      kpiStatus: ['Waiting for Customer'],     // extra tiles for these statuses (optional)
      openLabel: 'Open', doneLabel: 'Resolved',  // the words on the 'not finished' and 'finished well' tiles
      codePrefix: 'CMP-', codeDigits: 4,       // "Add" proposes the next number (optional)
      refs: [{ form: 'cus', mine: 'Customer', theirs: 'Code', label: 'Customer' }],   // link: my Customer = their Code. For a link that works both ways, the other form needs the mirror entry (see Customers below)
      sub: {                                   // a history log under every record (optional)
        name: 'Complaint Log', one: 'Log entry', plural: 'log entries', short: 'Log',   // short = the column heading for the count of entries
        fields: [
          ['Logged_At', 'Time', 'datetime'],
          ['Action', 'Action', 'dropdownprepopulated', ACTIONS, { req: 1 }],
          ['New_Status', 'Status After', 'dropdownprepopulated', STATUS],
          ['By', 'By', 'text'],
          ['Note', 'Note', 'textarea'],
        ],
        when: 'Logged_At', what: 'Action', who: 'By', note: 'Note',
        status: 'New_Status',                  // an entry with a status moves the record to that status
      },
    },
    {
      key: 'cus', name: 'Customers', one: 'Customer', plural: 'customers', icon: 'groups',
      fields: [
        ['Code', 'Customer ID', 'text', null, { req: 1 }],
        ['Title', 'Customer Name', 'text', null, { req: 1 }],
        ['Industry', 'Industry', 'dropdownprepopulated', INDUSTRY],
        ['Contact', 'Contact Person', 'text'],
        ['Email', 'Email', 'email'],
      ],
      code: 'Code', title: 'Title', bars: ['Industry'], cols: ['Code', 'Title', 'Industry', 'Contact'],
      codePrefix: 'CUS-', codeDigits: 3,
      refs: [{ form: 'cmp', mine: 'Code', theirs: 'Customer', label: 'Complaints' }],
    },
  ],

  /* Sample data. Returns { <form key>: [rows] }; a row may carry _sub: [log rows].
     Simulate the process: start each record, walk it through its steps, stop at today.
     Everything here is invented: example.com addresses, made-up names. */
  seed() {
    const now = new Date();
    const companies = ['Northwind Bakery', 'Harbour Freight Co', 'Lakeside Clinic', 'Summit Tools', 'Corner Bookshop', 'Bluebird Cafe',
      'Orchard Packaging', 'Riverside Motors', 'Maple Logistics', 'Pioneer Foods', 'Granite Works', 'Sunrise Pharmacy'];
    const people = ['Alex Tan', 'Maria Santos', 'Ravi Kumar', 'Emma Lee', 'David Wong', 'Sofia Rahman'];
    const staff = ['Care team: Jamie', 'Care team: Priya', 'Care team: Marcus'];
    const cus = companies.map((n, i) => ({ Code: 'CUS-' + String(i + 1).padStart(3, '0'), Title: n + ' (sample)', Industry: pick(INDUSTRY),
      Contact: pick(people), Email: 'hello@' + n.toLowerCase().replace(/[^a-z]/g, '') + '.example.com' }));
    const issues = { 'Product quality': ['Damaged on arrival', 'Wrong item in the box', 'Stopped working after a week'],
      'Late delivery': ['Order arrived five days late', 'Delivery window missed twice'], Billing: ['Charged twice', 'Discount not applied'],
      Service: ['No reply to three emails', 'Rude call handling'], Other: ['Request for a product manual'] };
    const cmp = [];
    for (let i = 1; i <= 40; i++) {
      const c = pick(cus);
      /* the planted finding: late deliveries are the biggest and slowest category */
      const cat = i % 5 === 0 ? 'Late delivery' : pick(CATEGORY);   // every fifth record by rule, plus its fair share by chance: about twice as common as any other category
      const sev = cat === 'Late delivery' ? pick(['Medium', 'High', 'High']) : pick(SEVERITY);
      /* half of everything arrived in the last two weeks, so there is live work on screen */
      const received = new Date(now - (rnd() < 0.5 ? int(0, 14) : int(15, 75)) * 864e5 - int(0, 500) * 6e4);
      const steps = Math.min(6, Math.max(1, Math.round((now - received) / 864e5 / (cat === 'Late delivery' ? 9 : 4)) + int(0, 1)));
      const log = []; let t = received, st = 'New';
      for (let k = 0; k < steps; k++) {
        if (k) t = new Date(+t + int(3, 40) * 36e5);
        if (t > now) break;
        const act = ACTIONS[k];
        st = k === 0 ? 'New' : k === 5 ? (rnd() < 0.85 ? 'Resolved' : 'Rejected') : k === steps - 1 && rnd() < 0.3 ? 'Waiting for Customer' : 'Investigating';
        log.push({ Logged_At: stamp(t), Action: act, New_Status: st, By: k ? pick(staff) : 'Web form',
          Note: act === 'Refund issued' ? 'Refund approved by the team lead.' : act === 'Called customer' ? 'Customer confirmed the details.' : '' });
      }
      const finished = st === 'Resolved' || st === 'Rejected';
      /* due dates: finished ones were due in the past; most open ones are still ahead, a few are overdue */
      const due = finished ? new Date(+received + 7 * 864e5) : new Date(+now + (i % 9 === 0 ? -int(1, 4) : int(1, 9)) * 864e5);   // one open record in nine is overdue, by rule and not by chance
      cmp.push({ Code: 'CMP-' + String(i).padStart(4, '0'), Title: pick(issues[cat]), Customer: c.Code, Category: cat, Severity: sev, Status: st,
        Assigned_To: pick(staff), Refund: st === 'Resolved' && rnd() < 0.4 ? int(2, 30) * 10 : '', Received_At: stamp(received), Due_At: stamp(due),
        Details: 'Sample complaint for the demo.', _sub: log });
    }
    return { cmp, cus };
  },
};
