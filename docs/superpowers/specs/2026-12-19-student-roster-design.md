# Student Roster App Design

Date: 2026-12-19  
Project path: `D:\IOS`

## Purpose

Personal web app for a learning center owner to keep student lists by class tab, mark daily attendance, count sessions, and calculate tuition per student. The app is opened in Safari and can be added to the Home Screen.

## Constraints

- Developer machine: Windows
- Daily use devices: iPhone 14 Pro Max and iPad Air 2, opened in Safari
- iPad Air 2 runs iPadOS 15; the web build must work in Safari on that device
- Hosting: free GitHub Pages
- No Apple Developer account for the first usable version
- Data stays in the browser on each device; no server database, login, or sync
- UI language: Vietnamese
- First working version is previewed on Windows in the browser, then published to GitHub Pages

## Stack

- Expo with TypeScript, exported as a static web app
- Local persistence in the browser
- GitHub Pages for free hosting
- Native App Store build is out of scope for this version

## Screens and behavior

### Main screen

- Horizontal tabs, one tab per center class, for example `Đàn 1`, `Múa`, `Nhảy`
- User can add, rename, and delete tabs
- Deleting a tab asks for confirmation, then deletes that tab and all students in it
- Empty state when there are no tabs: prompt to create the first class
- Empty state when a tab has no students: show the add row only
- Show today's date on the main screen

### Student list in the selected tab

Each student row shows:

- `STT`: auto-incremented within the current tab, starting at 1
- `Họ và Tên`
- `Lớp`: school class, for example `5A1`
- `Số điện thoại`
- `Số buổi`: number of attendance dates for that student
- `Điểm danh`: check button for today
- `Edit`

On a narrow iPhone screen the table scrolls horizontally so every column can be reached. On iPad the columns fit in one row.

The last row starts with `+`. Tapping `+` opens the add-student form.

Tapping `Edit` opens the edit-student form, plus a **Xóa học sinh** button. Delete asks for confirmation.

The same child in two center classes is entered twice, once in each tab. Records are independent.

### Attendance rules

- Attendance is stored as a list of dates on each student, one date per calendar day
- `Số buổi` is derived from the number of attendance dates and is not typed by hand
- On the main screen, the check button is for today only
- If today is not marked, tapping the button adds today's date, turns the check green, and increases `Số buổi` by 1
- If today is already marked, tapping the button again removes today's date, clears the green check, and decreases `Số buổi` by 1
- On a later day the button is unchecked again, while earlier dates remain in the student's date list

### Add and edit student forms

Both forms contain:

- `Họ và Tên`
- `Lớp`
- `Số điện thoại`
- `Số buổi`: read-only, calculated from attendance dates
- `Ngày điểm danh`: list of attended dates
- `Số tiền`: optional tuition per session, for example `50.000`
- `Thành tiền:` = `Số buổi` × `Số tiền`

On the date list the user can add a missing date and delete a mistaken date. A date can appear only once. Adding or deleting a date updates `Số buổi` and `Thành tiền`.

If `Số tiền` is empty, treat it as 0 and show `Thành tiền: 0`.

The edit form also has **Xóa học sinh**.

### STT rules

- STT is display order, not a stored identity
- After add or delete, remaining students in that tab are numbered 1..n again with no gaps
- Sort order is insertion order

## Data model

```text
AppData
  tabs: Tab[]

Tab
  id: string
  name: string
  students: Student[]

Student
  id: string
  fullName: string
  schoolClass: string
  phone: string
  feePerSession: number
  attendanceDates: string[]
```

`attendanceDates` stores unique calendar dates as `YYYY-MM-DD`.

`Số buổi` = `attendanceDates.length`

`Thành tiền` = `Số buổi` × `feePerSession`

Validation:

- Tab name: required, trimmed, unique among tabs (case-insensitive)
- Student full name: required, trimmed
- School class: required, trimmed
- Phone: required, trimmed; digits and common phone characters allowed
- Fee: optional; empty means 0; if entered, must be a number greater than or equal to 0; display with `.` thousands separators
- Attendance date: required when adding a date; one date per student per day

## Persistence

- Save the full `AppData` in the browser after every successful add, edit, delete, attendance change, or fee change
- Reload from local storage on app start
- If stored data is missing or unreadable, start with an empty tab list and do not crash
- Data on iPhone and iPad stays separate
- Clearing Safari website data deletes the roster on that device

## Hosting and daily use

- Publish the static web app to free GitHub Pages
- A free public GitHub repository is acceptable
- The public page shows the empty app shell; student data is not stored on GitHub
- Open the GitHub Pages URL in Safari, then use Add to Home Screen
- First open needs network to load the app
- After the app has loaded, roster edits work from local storage on that device
- The Windows computer does not need to stay on for daily use after publishing

## Architecture

- `storage`: load/save `AppData` in the browser
- `roster`: pure functions to add/rename/delete tabs, add/edit/delete students, toggle today's attendance, add/delete attendance dates, and derive STT, session count, and tuition
- UI screens/components: tab bar, student table, add/edit forms, confirm dialogs

## Error handling

- Block save when required fields are empty or invalid; show a short Vietnamese message
- Confirm before deleting a student or a tab
- Storage write failure: keep current in-memory data and show an error message
- Reject a duplicate attendance date for the same student

## Testing

- Unit tests for roster operations: add tab, unique tab names, delete tab, add student, edit student, delete student, STT renumbering, toggle today's attendance, add/delete attendance dates, session count, tuition calculation
- Manual check on Windows preview: create tabs, add/edit/delete students, mark attendance, enter fee, confirm thành tiền, restart preview and confirm data remains
- Manual check on Safari after GitHub Pages publish: open the URL on iPhone or iPad, add to Home Screen, reload, and confirm data remains

## Out of scope

- Native App Store or TestFlight install
- Apple Developer paid account
- Login, multi-device sync, Excel export
- Shared student records across tabs
- Private GitHub Pages hosting
