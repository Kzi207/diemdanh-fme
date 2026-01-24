
import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate, useLocation, Link, useNavigate, Outlet } from 'react-router-dom';
import { LayoutDashboard, Users, BookOpen, LogOut, Menu, X, BarChart3, Settings as SettingsIcon, Globe, QrCode, Award, Home, Repeat, Search, Calendar, Calculator, FileText, AlertTriangle, Wrench } from 'lucide-react';
import { isLoggedIn, logout, getCurrentUser } from './services/storage';

// === CẤU HÌNH BẢO TRÌ ===
const MAINTENANCE_CONFIG = {
  enabled: false, // Bật/Tắt thông báo bảo trì
  message: 'Hệ thống đang trong quá trình bảo trì. Một số tính năng có thể bị gián đoạn.',
  startTime: '2026-01-21 22:00', // Thời gian bắt đầu (tùy chọn)
  endTime: '2026-01-22 02:00', // Thời gian kết thúc (tùy chọn)
  type: 'warning' as 'warning' | 'error' | 'info', // Loại thông báo
  allowAccess: true // Cho phép truy cập hệ thống hay không
};

// Component Banner Bảo Trì
const MaintenanceBanner: React.FC = () => {
  const [visible, setVisible] = useState(true);

  if (!MAINTENANCE_CONFIG.enabled || !visible) return null;

  const typeStyles = {
    warning: 'bg-yellow-50 border-yellow-500 text-yellow-900',
    error: 'bg-red-50 border-red-500 text-red-900',
    info: 'bg-blue-50 border-blue-500 text-blue-900'
  };

  const iconColor = {
    warning: 'text-yellow-600',
    error: 'text-red-600',
    info: 'text-blue-600'
  };

  return (
    <div className={`${typeStyles[MAINTENANCE_CONFIG.type]} border-b-4 px-4 py-3 sticky top-0 z-50 shadow-md`}>
      <div className="container mx-auto flex items-start gap-3">
        <Wrench className={`${iconColor[MAINTENANCE_CONFIG.type]} shrink-0 mt-0.5`} size={24} />
        <div className="flex-1">
          <h3 className="font-bold text-base mb-1">Thông báo bảo trì hệ thống</h3>
          <p className="text-sm opacity-90">{MAINTENANCE_CONFIG.message}</p>
          {MAINTENANCE_CONFIG.startTime && MAINTENANCE_CONFIG.endTime && (
            <p className="text-xs mt-2 opacity-75">
              Thời gian: {MAINTENANCE_CONFIG.startTime} - {MAINTENANCE_CONFIG.endTime}
            </p>
          )}
        </div>
        <button
          onClick={() => setVisible(false)}
          className="text-gray-600 hover:text-gray-900 p-1 rounded hover:bg-black/10 transition-colors shrink-0"
          title="Ẩn thông báo"
        >
          <X size={20} />
        </button>
      </div>
    </div>
  );
};

// Component Màn Hình Bảo Trì (khi không cho phép truy cập)
const MaintenanceScreen: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-2xl p-8 text-center">
        <div className="bg-yellow-100 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
          <Wrench className="text-yellow-600" size={48} />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Hệ thống đang bảo trì</h1>
        <p className="text-gray-600 text-lg mb-6">{MAINTENANCE_CONFIG.message}</p>
        {MAINTENANCE_CONFIG.startTime && MAINTENANCE_CONFIG.endTime && (
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <p className="text-sm text-gray-700">
              <strong>Thời gian bảo trì:</strong><br />
              {MAINTENANCE_CONFIG.startTime} - {MAINTENANCE_CONFIG.endTime}
            </p>
          </div>
        )}
        <p className="text-gray-500 text-sm">
          Chúng tôi đang nỗ lực khôi phục hệ thống sớm nhất có thể.<br />
          Xin lỗi vì sự bất tiện này!
        </p>
      </div>
    </div>
  );
};

// Lazy loading các trang để tối ưu bundle size
const Landing = React.lazy(() => import('./pages/Landing'));
const Login = React.lazy(() => import('./pages/Login'));
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const ClassManagement = React.lazy(() => import('./pages/ClassManagement'));
const ActivityManager = React.lazy(() => import('./pages/ActivityManager'));
const AttendanceScanner = React.lazy(() => import('./pages/AttendanceScanner'));
const Reports = React.lazy(() => import('./pages/Reports'));
const Settings = React.lazy(() => import('./pages/Settings'));
const GuestView = React.lazy(() => import('./pages/GuestView'));
const QuickScan = React.lazy(() => import('./pages/QuickScan'));
const DRLManager = React.lazy(() => import('./pages/DRLManager'));
const DRLForm = React.lazy(() => import('./pages/DRLForm'));
const GradingPeriods = React.lazy(() => import('./pages/GradingPeriods'));
const GPAManager = React.lazy(() => import('./pages/GPAManager'));
const DRLStatistics = React.lazy(() => import('./pages/DRLStatistics'));

// Lazy loading backup pages
const BackupHome = React.lazy(() => import('./pages/backup').then(m => ({ default: m.BackupHome })));
const BackupLocal = React.lazy(() => import('./pages/backup').then(m => ({ default: m.BackupLocal })));
const BackupCloud = React.lazy(() => import('./pages/backup').then(m => ({ default: m.BackupCloud })));
const BackupRestore = React.lazy(() => import('./pages/backup').then(m => ({ default: m.BackupRestore })));

// Loading component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <div className="text-center">
      <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-emerald-500 border-t-transparent"></div>
      <p className="mt-4 text-gray-600 font-medium">Đang tải...</p>
    </div>
  </div>
);

const PrivateRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  return isLoggedIn() ? children : <Navigate to="/login" />;
};

const Sidebar: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const currentUser = getCurrentUser();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isAdmin = currentUser?.role === 'admin';
  const isStudent = currentUser?.role === 'student';

  // Xác định Chế độ Hệ thống
  const isDRLMode = location.pathname.startsWith('/drl');
  const isGPAMode = location.pathname.startsWith('/gpa');

  // --- CẤU HÌNH MENU ---
  let menuItems: any[] = [];
  let systemName = "Hệ thống Điểm Danh";
  let themeColor = "blue"; // Màu chủ đạo mặc định

  if (isDRLMode) { // === CHẾ ĐỘ: ĐIỂM RÈN LUYỆN (INDIGO) ===
    systemName = "Hệ thống DRL";
    themeColor = "indigo";

    menuItems = [
      { path: '/drl', icon: Award, label: 'Chấm Điểm Rèn Luyện' },
    ];

    // Thêm Menu Quản lý cho Admin/BCH/Lớp trưởng
    if (['admin', 'monitor', 'bch', 'doankhoa'].includes(currentUser?.role || '')) {
      menuItems.push({ path: '/drl/statistics', icon: FileText, label: 'Thống Kê ĐRL' });
      menuItems.push({ path: '/drl/classes', icon: Users, label: 'Quản lý Lớp & SV' });
    }

    // Thêm Menu Quản lý Đợt chấm cho Admin
    if (currentUser?.role === 'admin') {
      menuItems.push({ path: '/drl/periods', icon: Calendar, label: 'Quản lý Đợt chấm' });
    }

  } else if (isGPAMode) { // === CHẾ ĐỘ: QUẢN LÝ ĐÀO TẠO (GREEN) ===
    systemName = "Quản lý Đào tạo";
    themeColor = "green";

    menuItems = [
      { path: '/gpa', icon: Calculator, label: 'Tính điểm GPA' },
    ];

    if (isAdmin) { // Sử dụng các route con bắt đầu bằng /gpa để giữ ngữ cảnh
      menuItems.push({ path: '/gpa/periods', icon: Calendar, label: 'Quản lý Học kỳ' });
      menuItems.push({ path: '/gpa/classes', icon: Users, label: 'Quản lý Lớp & SV' });
    }

  } else { // === CHẾ ĐỘ: ĐIỂM DANH (BLUE - MẶC ĐỊNH) ===
    systemName = "Hệ thống Điểm Danh";
    themeColor = "blue";

    if (['admin', 'monitor', 'doankhoa'].includes(currentUser?.role || '')) {
      menuItems = [
        { path: '/dashboard', icon: LayoutDashboard, label: 'Tổng Quan' },
        { path: '/classes', icon: Users, label: 'Lớp Học & SV' },
        { path: '/activities', icon: BookOpen, label: 'Học Phần & Điểm Danh' },
        { path: '/scan', icon: QrCode, label: 'Quét Nhanh' },
        { path: '/reports', icon: BarChart3, label: 'Báo Cáo Thống Kê' },
      ];
    } else if (currentUser?.role === 'student') { // Menu cho Sinh viên
      menuItems = [
        { path: '/public', icon: Search, label: 'Tra cứu Điểm danh' },
      ];
    }
  }

  // Các lớp CSS theo chủ đề động
  const bgSoft = `bg-${themeColor}-50`;
  const textDark = `text-${themeColor}-900`;
  const textPrimary = `text-${themeColor}-700`;
  const textIcon = `text-${themeColor}-600`;
  const borderSoft = `border-${themeColor}-100`;
  const tagBg = `bg-${themeColor}-100`;

  const overlayClass = isOpen ? "fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden" : "hidden";
  const sidebarClass = `fixed top-0 left-0 h-full w-64 bg-white shadow-xl z-30 transform transition-transform duration-300 md:translate-x-0 md:static md:shadow-none ${isOpen ? 'translate-x-0' : '-translate-x-full'} flex flex-col font-[Segoe UI,Arial,sans-serif]`;

  return (
    <>
      <div className="hidden">{/* Tải trước */}</div>
      <div className={overlayClass} onClick={onClose}></div>
      <div className={sidebarClass}>
        {/* TIÊU ĐỀ THƯƠNG HIỆU */}
        <div className="flex flex-col items-center px-4 py-6 border-b border-gray-100 shrink-0 bg-white text-center relative">
          <button onClick={onClose} className="md:hidden text-gray-400 hover:text-gray-600 absolute top-4 right-4"><X /></button>
          <div className="mb-4">
            <img src="./logo_khoaktck_ctut.png" alt="Logo" className="w-[56px] h-[56px] object-contain mx-auto" />
          </div>
          <div className="w-full">
            <div className="font-bold text-[#1e3a8a] text-[10px] uppercase mb-0.5">TRƯỜNG ĐẠI HỌC</div>
            <div className="font-black text-[#1e3a8a] text-[12px] uppercase leading-tight mb-2">KỸ THUẬT – CÔNG NGHỆ CẦN THƠ</div>

            <div className="w-12 h-[2px] bg-blue-600 mx-auto mb-2"></div>

            <div className="font-black text-blue-700 text-[11px] uppercase tracking-wide">KHOA KỸ THUẬT CƠ KHÍ</div>
          </div>
          <div className={`mt-4 px-3 py-1 rounded-full text-[10px] font-bold uppercase w-fit tracking-wide ${tagBg} ${textPrimary}`}>
            {systemName}
          </div>
        </div>

        {/* THÔNG TIN NGƯỜI DÙNG */}
        <div className={`px-4 py-3 border-b ${bgSoft} ${borderSoft}`}>
          <div className={`text-xs font-bold uppercase tracking-wide ${textIcon}`}>Xin chào</div>
          <div className={`text-sm font-bold truncate ${textDark}`}>{currentUser?.name}</div>
          <div className={`text-xs capitalize ${textIcon}`}>{currentUser?.role}</div>
        </div>

        {/* CÁC LIÊN KẾT ĐIỀU HƯớNG */}
        <nav className="p-4 space-y-2 flex-1 overflow-y-auto">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => { if (window.innerWidth < 768) onClose() }}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${location.pathname === item.path ? `${bgSoft} ${textIcon}` : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <item.icon size={20} />
              {item.label}
            </Link>
          ))}
        </nav>

        {/* CÁC HÀNH ĐỘNG CHÂN TRANG */}
        <div className="p-4 border-t border-gray-100 shrink-0 space-y-2">
          {/* Nút Trang chủ */}
          <Link
            to="/"
            onClick={() => { if (window.innerWidth < 768) onClose() }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors border border-gray-200"
            title="Quay về trang chủ"
          >
            <Home size={20} /> Trang chủ
          </Link>

          {/* Nút Cài đặt */}
          <Link
            to={isDRLMode ? '/drl/settings' : isGPAMode ? '/gpa/settings' : '/settings'}
            onClick={() => { if (window.innerWidth < 768) onClose() }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors border border-gray-200"
          >
            <SettingsIcon size={20} /> Cài đặt
          </Link>

          {/* Nút chuyển hệ thống: Ẩn đối với sinh viên */}
          {!isStudent && (
            <Link
              to="/"
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors border border-gray-200"
              title="Quay về màn hình chọn hệ thống"
            >
              <Repeat size={20} /> Chuyển hệ thống
            </Link>
          )}

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-red-500 hover:bg-red-50 transition-colors"
          >
            <LogOut size={20} /> Đăng xuất
          </button>
        </div>
      </div>
    </>
  );
};

const Layout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);
  const location = useLocation();
  const isScanner = location.pathname.includes('/attendance/');

  const isDRLMode = location.pathname.startsWith('/drl');
  const isGPAMode = location.pathname.startsWith('/gpa');

  let headerColor = "text-blue-700";
  let headerTitle = "Điểm Danh QR";

  if (isDRLMode) {
    headerColor = "text-indigo-700";
    headerTitle = "Điểm Rèn Luyện";
  } else if (isGPAMode) {
    headerColor = "text-green-700";
    headerTitle = "Quản lý Đào tạo";
  }

  if (isScanner) return <>{children || <Outlet />}</>;

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Banner Bảo Trì */}
      <MaintenanceBanner />

      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-40 bg-white h-16 border-b border-gray-100 flex items-center px-4 md:hidden shrink-0 shadow-sm">
          <button onClick={() => setIsSidebarOpen(true)} className="text-gray-600 p-2 -ml-2 hover:bg-gray-100 rounded-lg transition-colors">
            <Menu />
          </button>
          <span className={`ml-2 font-bold ${headerColor} truncate max-w-[200px]`}>
            {headerTitle}
          </span>
        </header>
        <main className="flex-1 overflow-y-auto">
          {children || <Outlet />}
        </main>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  // Kiểm tra chế độ bảo trì toàn hệ thống
  if (MAINTENANCE_CONFIG.enabled && !MAINTENANCE_CONFIG.allowAccess) {
    return <MaintenanceScreen />;
  }

  return (
    <HashRouter>
      <React.Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/public" element={<GuestView />} />

          {/* QUẢN LÝ SAO LƯU - Tách biệt hoàn toàn với web chính */}
          <Route path="/backup" element={<BackupHome />} />
          <Route path="/backup/local" element={<BackupLocal />} />
          <Route path="/backup/cloud" element={<BackupCloud />} />
          <Route path="/backup/restore" element={<BackupRestore />} />

          {/* TRUY CẬP CÔNG KHAI CHO CÀI ĐẶT (Để cho phép cấu hình trước khi đăng nhập) */}
          <Route path="/settings" element={<Settings />} />

          <Route path="/attendance/:activityId" element={<AttendanceScanner />} />

          {/* Xử lý tất cả các route được bảo vệ */}
          <Route path="*" element={
            <PrivateRoute>
              <Layout>
                <Routes>
                  {/* --- ROUTES HỆ THỐNG DRL --- */}
                  <Route path="/drl" element={<DRLManager />} />
                  <Route path="/drl/form/:studentId" element={<DRLForm />} />
                  <Route path="/drl/statistics" element={<DRLStatistics />} />
                  <Route path="/drl/classes" element={<ClassManagement />} />
                  <Route path="/drl/periods" element={<GradingPeriods />} />
                  <Route path="/drl/settings" element={<Settings />} />
                  {/* --- ROUTES HỆ THỐNG ĐIỂM DANH --- */}
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/scan" element={<QuickScan />} />
                  <Route path="/classes" element={<ClassManagement />} />
                  <Route path="/activities" element={<ActivityManager />} />
                  <Route path="/reports" element={<Reports />} />
                  {/* --- ROUTES HỆ THỐNG ĐÀO TẠO (GPA) - ĐỘC LẬP --- */}
                  <Route path="/gpa" element={<GPAManager />} />
                  <Route path="/gpa/classes" element={<ClassManagement />} />
                  <Route path="/gpa/periods" element={<GradingPeriods />} />
                  <Route path="/gpa/settings" element={<Settings />} />

                  <Route path="*" element={<Navigate to="/" />} />
                </Routes>
              </Layout>
            </PrivateRoute>
          } />
        </Routes>
      </React.Suspense>
    </HashRouter>
  );
};

export default App;
