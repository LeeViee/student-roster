# Create User Design

Date: 2026-12-22  
Project path: `D:\IOS`

## Purpose

Separate account creation from login. A new username is created only when the user presses **Tạo user**. Login no longer creates an account automatically.

## Screen

The login screen keeps **User**, **Pass**, and the eye toggle.

Below the fields there are two buttons on the same form:

- **Đăng nhập**
- **Tạo user**

There is no confirm-password field and no separate create-account screen.

## Create user

- Requires a valid username and a non-empty password.
- Username rules stay the same: letters, numbers, underscore; stored in uppercase.
- If the username already exists online, show `User đã tồn tại` and stay on the login screen.
- If the username is new, create the online account, save the session, and open `Danh sách lớp (USER)`.
- A newly created user always starts with an empty class list.
- Creating a user does not copy class data already stored on the device.

## Login

- Requires a valid username and a non-empty password.
- If the username does not exist online, show `User chưa tồn tại` and do not create an account.
- If the password is wrong, show `Sai mật khẩu`.
- If this device already has local data for that username, keep the local data.
- If this device has no local data for that username, download the online data.
- After a successful login, save the session and open `Danh sách lớp (USER)`.

## Unchanged behavior

- Reopening the app still restores the saved session.
- GitHub token stays hidden and auto-filled.
- `Update online` still uploads the current local data.
- Double-clicking the title still offers `Đồng bộ từ hệ thống về máy`.

## Errors

- Invalid username: `Tên user không hợp lệ`
- Empty password: `Hãy nhập mật khẩu`
- Missing sync token: `Chưa có mã đồng bộ`
- Network failure: `Không kết nối được hệ thống`
- Online read/write failure: existing download or upload error text

## Testing

- Login rejects an unknown username and does not write an online account.
- Login with the correct password prefers local data when it exists.
- Create user rejects an existing username.
- Create user writes a new online account with empty class data.
- Create user ignores existing local class data on the device.
