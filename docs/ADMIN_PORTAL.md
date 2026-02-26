# 🛡️ ADMIN PORTAL - Hệ Thống Quản Trị Bảo Mật

## 📌 Tổng Quan

Admin Portal là hệ thống quản trị độc lập, hoàn toàn tách biệt khỏi hệ thống chính. Được bảo vệ bởi xác thực riêng với username/password và token-based authentication.

## 🔐 Thông Tin Đăng Nhập

Thông tin đăng nhập được cấu hình trong file `.env`:

```env
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123456
ADMIN_SECRET_KEY=kzi207-admin-secret-key-2026
```

**⚠️ QUAN TRỌNG**: Hãy thay đổi mật khẩu mặc định ngay sau khi cài đặt!

## 🚀 Truy Cập

- **URL**: `/#/admin/login`
- **Tên đăng nhập mặc định**: `admin`
- **Mật khẩu mặc định**: `admin123456`

## ✨ Tính Năng

### 1. 📊 Dashboard
- Thống kê tổng quan hệ thống
- Số lượng người dùng
- Người dùng đang hoạt động
- Lượt truy cập hôm nay
- Danh sách người dùng gần đây
- Nhật ký truy cập gần đây

**URL**: `/#/admin/dashboard`

### 2. 👥 Quản Lý Người Dùng
- Xem danh sách tất cả người dùng
- Tìm kiếm theo tên, username, email
- Lọc theo vai trò (admin, monitor, student, etc.)
- Xem thông tin chi tiết: email, lần đăng nhập cuối, ngày tạo
- Thống kê số lượng theo vai trò

**URL**: `/#/admin/users`

### 3. 📝 Nhật Ký Truy Cập
- Xem tất cả logs truy cập hệ thống
- Tìm kiếm theo username, hành động, IP
- Lọc theo thời gian (hôm nay, hôm qua, 7 ngày, 30 ngày)
- Lọc theo loại hành động
- Xem IP address và User Agent
- Tự động tracking các hành động:
  - Đăng nhập/Đăng xuất
  - Xem dữ liệu
  - Tạo/Sửa/Xóa
  - Và nhiều hơn nữa...

**URL**: `/#/admin/logs`

### 4. ⚙️ Chế Độ Bảo Trì
- Bật/tắt chế độ bảo trì hệ thống
- Cho phép/chặn truy cập trong khi bảo trì
- Xem thông tin cấu hình hệ thống
- Lưu và áp dụng thay đổi

**URL**: `/#/admin/panel`

## 🔒 Bảo Mật

### Cơ Chế Xác Thực
1. **Đăng nhập riêng biệt**: Admin Portal có hệ thống xác thực riêng, tách biệt hoàn toàn với hệ thống chính
2. **Token-based Auth**: Sử dụng HMAC-SHA256 để tạo token
3. **Session timeout**: Token hết hạn sau 24 giờ
4. **Backend validation**: Tất cả API endpoints đều được bảo vệ bởi middleware authentication

### API Endpoints
Tất cả admin endpoints đều yêu cầu token trong header:

```
Authorization: Bearer <token>
```

**Endpoints**:
- `POST /admin-api/login` - Đăng nhập admin (public)
- `GET /admin-api/stats` - Lấy thống kê (protected)
- `GET /admin-api/logs` - Lấy nhật ký (protected)
- `GET /admin-api/users` - Lấy danh sách users (protected)
- `POST /admin-api/config/update` - Cập nhật config (protected)

## 📁 Cấu Trúc File

```
pages/
├── AdminLogin.tsx          # Trang đăng nhập admin
├── AdminDashboard.tsx      # Dashboard tổng quan
├── AdminPanel.tsx          # Quản lý bảo trì
├── AdminUsers.tsx          # Quản lý người dùng
└── AdminLogs.tsx          # Xem nhật ký

services/
└── adminAuth.ts           # Service xác thực admin

server-mysql.ts            # Backend API với admin endpoints
```

## 🎨 Giao Diện

- **Màu chủ đạo**: Purple/Indigo gradient
- **Thiết kế**: Modern, responsive, animations
- **Icons**: Lucide-react
- **Styling**: Tailwind CSS

## 💾 Lưu Trữ

- **Access Logs**: Lưu trong memory (tối đa 10,000 bản ghi)
- **Admin Session**: LocalStorage (client-side)
- **Config**: File `config.json` với backup tự động

## ⚡ Quick Start

1. Đảm bảo server backend đang chạy:
   ```bash
   npm run server
   ```

2. Truy cập trang admin:
   ```
   http://localhost:5173/#/admin/login
   ```

3. Đăng nhập với credentials trong `.env`

4. Khám phá Dashboard và các tính năng!

## 🔧 Cấu Hình Nâng Cao

### Thay Đổi Credentials
Chỉnh sửa file `.env`:
```env
ADMIN_USERNAME=your_username
ADMIN_PASSWORD=your_secure_password
ADMIN_SECRET_KEY=your_very_long_random_secret_key
```

### Thay Đổi Session Timeout
Chỉnh sửa trong `services/adminAuth.ts`:
```typescript
expiresAt: Date.now() + (24 * 60 * 60 * 1000), // 24 giờ
```

### Tăng Giới Hạn Logs
Chỉnh sửa trong `server-mysql.ts`:
```typescript
if (accessLogs.length > 10000) { // Thay đổi số này
  accessLogs.pop();
}
```

## 🚨 Lưu Ý Quan Trọng

1. **Bảo mật mật khẩu**: Luôn thay đổi mật khẩu mặc định
2. **HTTPS**: Sử dụng HTTPS trong production
3. **Backup config**: File `config.backup.json` tự động được tạo khi cập nhật cấu hình
4. **Logs rotation**: Logs sẽ tự động xóa khi vượt quá giới hạn
5. **Token security**: Không chia sẻ token với người khác

## 📞 Hỗ Trợ

Nếu gặp vấn đề, vui lòng liên hệ qua các kênh trong Contact Bubble trên website.

---

**© 2026 - Admin Portal v1.0**
