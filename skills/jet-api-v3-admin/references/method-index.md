# jet-api-v3-admin: method index

> Part of the `jet-api-v3-admin` skill. Back to [SKILL.md](../SKILL.md).

Every API method this skill names, under the file that documents it. Find the method, open
that one file. A method that is not here is not covered by this skill: `/jet-start` says which
skill owns what.

## [gen7-site-admin.md](gen7-site-admin.md)

`adminListDevices`, `adminListPasskeys`, `adminRemoveDevice`, `adminRemovePasskey`, `adminRemoveUserDevices`, `checkShareShortName`, `decideDeviceRequest`, `deleteMailServer`, `deleteSSOProvider`, `deleteSecretKey`, `emptyTrash`, `getAllowedFileTypes`, `getAppGroups`, `getChangeLog`, `getChangeLogSettings`, `getFieldSeveralChoices`, `getFormDependents`, `getFormHistory`, `getFormSettings`, `getFormsCreated`, `getMailServers`, `getPasskeySettings`, `getSSOProviders`, `getSecretKeys`, `getShareShortAddresses`, `getSystemSettings`, `getTrash`, `purgeTrashedForm`, `removeFormApiKey`, `removeShareShortAddress`, `renewPublicAccessLink`, `restoreFromTrash`, `saveMailServer`, `saveSSOProvider`, `saveSecretKey`, `setAllowedFileTypes`, `setChangeLogSettings`, `setFieldsOrder`, `setFormsOrder`, `setPasskeySettings`, `setShareShortAddress`, `setTrustedDeviceSettings`, `testMailServer`, `updateAppGroup`, `updateFormApiKey`, `updateFormSettings`, `updateSystemSettings`

## [gen7-sign-in-security.md](gen7-sign-in-security.md)

`adminCancelAccessKey`, `adminGetAccessKeyActivity`, `adminListAccessKeys`, `adminRemoveAllDevices`, `adminRemoveUserPasskeys`, `adminResetSecondStep`, `adminUnlockUser`, `changeExpiredPassword`, `confirmDeviceCode`, `endDeviceTrust`, `enrolDevice`, `getAccessKeySettings`, `getDeviceChallenge`, `getDeviceEnrolmentStatus`, `getPasskeyStatus`, `getSecurityPolicy`, `getTrustedDeviceSettings`, `getUserSecurity`, `listMyDevices`, `listMyPasskeys`, `passkeyEnrol`, `passkeyEnrolOptions`, `passkeySignIn`, `passkeySignInOptions`, `passkeyStepOptions`, `passkeyStepVerify`, `recoveryCodeVerify`, `recoveryCodesNew`, `removeMyDevice`, `removeMyOtherDevices`, `removeMyPasskey`, `renameMyDevice`, `renameMyPasskey`, `setAccessKeySettings`, `setDeviceExempt`, `setSecurityPolicy`, `totpRemove`, `totpSetupConfirm`, `totpSetupStart`, `totpVerify`, `trustThisDevice`, `verify2FACode`

## [gen7-users.md](gen7-users.md)

`adminSetPassword`, `changePassword`, `checkPersonName`, `createUser`, `get2FAStatus`, `getAppManagers`, `getMyAdminScope`, `getUser`, `getUserInfo`, `getUsers`, `removeAppManager`, `resetPassword`, `sendWelcomeEmail`, `set2FA`, `setAppManager`, `setUserActive`, `updateUser`

## [gen7-housekeeping.md](gen7-housekeeping.md)

`applyThemeFile`, `cancelJob`, `clearOldData`, `clearOldTriggerHistory`, `clearPersonalisationImage`, `createBackupKey`, `deleteBackupDestination`, `deleteBackupKey`, `deleteEmailQueueItems`, `deletePermissionGroup`, `dismissReadTableAdvice`, `exportTheme`, `getAICalls`, `getAIProfiles`, `getAITemplates`, `getActivityLogs`, `getBackupHistory`, `getBackupRequest`, `getBackupSetup`, `getDiskUsage`, `getFieldValueResidue`, `getFormsActivity`, `getHistoryOptions`, `getPersonalisation`, `getReadTableRow`, `getReadTables`, `getSignInProviders`, `getThemeFiles`, `listJobs`, `optimizeTables`, `purgeFieldValues`, `repairRecordOwners`, `requeueEmailJobs`, `resetTheme`, `runBackupNow`, `saveAIProfile`, `saveBackupDestination`, `sendTestEmail`, `setAIReading`, `setBackupSchedule`, `setHistoryOptions`, `setPersonalisationImage`, `setReadTableForm`, `setReadTableSorts`, `setReadTables`, `signEveryoneOut`, `testBackupDestination`

## [forms-update-delete.md](forms-update-delete.md)

`authenticate`, `createCustomForm`, `deleteForm`, `deleteTrigger`, `getCustomForm`, `getDeletedForms`, `getExtMethods`, `getFormInfo`, `getForms`, `getTriggers`, `restoreForm`, `updateCustomForm`, `updateForm`

## [newer-builds.md](newer-builds.md)

`cancelScheduledJob`, `createDashboardItem`, `createPublicAccessLink`, `createReport`, `deleteDashboardItem`, `deleteFormGroup`, `deletePublicAccessLink`, `deleteReport`, `downloadFile`, `exportSite`, `exportUsers`, `getDashboardItems`, `getEmailQueue`, `getFormApiKey`, `getPublicAccessLinks`, `getPublicForm`, `getReports`, `getScheduledJobs`, `importSite`, `importUsers`, `regenerateFormApiKey`, `runReport`, `ssoLogin`, `submitPublicForm`, `updateDashboardItem`

## [field-types.md](field-types.md)

`createDiscussionMessage`, `createRecord`, `getDiscussionMessages`, `getDiscussionRooms`, `getResourceFiles`, `getResourceRooms`, `uploadResourceFile`

## [create-form.md](create-form.md)

`createFieldMapping`, `createForm`, `createSubformRecord`, `deleteRecord`, `getRecord`, `getRecords`, `getSubformRecords`, `updateRecord`

## [permission-groups.md](permission-groups.md)

`createPermissionGroup`, `getPermissionGroups`, `updatePermissionGroup`, `updateUserGroups`

## [fields.md](fields.md)

`createRecordsBatch`, `deleteFieldMapping`, `getFieldMappings`, `getFormFields`, `getFormsList`, `searchRecords`, `updateFieldMapping`, `updateRecords`

## [SKILL.md (the main file)](../SKILL.md)

`createTrigger`, `enableTrigger`, `exportTriggers`, `getTriggerHistoryByForm`, `getTriggersByActionType`, `getTriggersByEventType`, `getTriggersCount`, `importTriggers`, `setTriggersOrder`

## [gen7-differences.md](gen7-differences.md)

`deleteNotification`, `deleteTriggerAction`, `getApiInfo`
