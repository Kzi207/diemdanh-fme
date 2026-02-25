
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { login, getApiUrl, getCurrentUser, logout, loginWithGoogleAccount } from '../services/storage';
import { Lock, LogIn, User, ArrowLeft, Settings, AlertCircle, Info, HelpCircle } from 'lucide-react';
import { signInWithGoogle, isFirebaseConfigured } from '../services/firebase';
import configData from '../config.json';

const Login: React.FC = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [hasFirebase, setHasFirebase] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();

    const from = (location.state as any)?.from || '/';

    useEffect(() => {
        setHasFirebase(isFirebaseConfigured());
    }, []);

    const handlePostLogin = (user: any) => {
        // --- ƯU TIÊN 1: LOGIC GPA (QUẢN LÝ ĐÀO TẠO) ---
        if (from.startsWith('/gpa')) {
            navigate('/gpa', { replace: true });
            return;
        }

        // --- ƯU TIÊN 2: CÁC LOGIC KHÁC ---
        if (user?.role === 'student') {
            // SINH VIÊN:
            if (from.startsWith('/drl')) {
                navigate(`/drl/form/${user.username}`, { replace: true });
            } else if (from.startsWith('/dashboard')) {
                navigate('/public', { replace: true });
            } else {
                navigate(`/drl/form/${user.username}`, { replace: true });
            }
            return;
        }

        // ADMIN / MONITOR / CÁN BỘ:
        if (from === '/drl' || from.startsWith('/drl')) {
            navigate('/drl', { replace: true });
            return;
        }

        if (from === '/' || from === '/login') {
            navigate('/dashboard', { replace: true });
        } else {
            navigate(from, { replace: true });
        }
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const result = await login(username, password);
            if (result.success) {
                handlePostLogin(result.user);
            } else {
                setError(result.message || 'Đăng nhập thất bại.');
            }
        } catch (e: any) {
            console.error("Login Error:", e);
            setError(e.message || 'Lỗi kết nối Server.');
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        setLoading(true);
        setError('');
        try {
            const googleUser = await signInWithGoogle();
            if (!googleUser) {
                setLoading(false);
                return; // Người dùng đã hủy
            }

            if (googleUser && googleUser.email) {
                const result = await loginWithGoogleAccount(googleUser.email, googleUser.displayName || 'Student');

                if (result.success) {
                    handlePostLogin(result.user);
                } else {
                    setError(result.message || 'Đăng nhập Google thất bại');
                }
            }
        } catch (e: any) {
            console.error(e);
            setError(e.message || "Lỗi không xác định");
        } finally {
            setLoading(false);
        }
    };

    // Xác định tiêu đề dựa trên trang đích để hiển thị cho thân thiện
    const getSystemName = () => {
        if (from.includes('/drl')) return 'Hệ Thống Điểm Rèn Luyện';
        if (from.includes('/gpa')) return 'Cổng Thông Tin Đào Tạo';
        if (from.includes('/dashboard')) return 'Quản Lý Điểm Danh';
        return 'Đăng Nhập Hệ Thống';
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4 font-[Segoe UI,Arial,sans-serif]">
            <div className="max-w-md w-full bg-white rounded-xl shadow-xl overflow-hidden relative">
                <button
                    onClick={() => navigate('/')}
                    className="absolute top-4 left-4 p-2 text-gray-400 hover:text-blue-600 hover:bg-gray-100 rounded-full transition-colors z-10"
                    title="Quay lại trang chủ"
                >
                    <ArrowLeft size={20} />
                </button>

                <Link
                    to="/settings"
                    className="absolute top-4 right-4 p-2 text-gray-300 hover:text-blue-600 hover:bg-gray-100 rounded-full transition-colors z-10"
                    title="Cài đặt kết nối"
                >
                    <Settings size={18} />
                </Link>

                <div className="bg-white p-8 border-b border-gray-100 flex flex-col items-center text-center pt-10">
                    <img src={configData.websiteLogo || "./logo_khoaktck_ctut.png"} alt="Logo" className="w-[80px] h-[80px] object-contain mb-4" />
                    <div className="flex flex-col items-center justify-center w-full px-2">
                        <div className="font-bold text-[#1e3a8a] leading-none mb-1 text-[13px] sm:text-[14px]">TRƯỜNG ĐẠI HỌC</div>
                        <div className="font-black text-[#1e3a8a] uppercase leading-none mb-3 text-[16px] sm:text-[18px]">KỸ THUẬT – CÔNG NGHỆ CẦN THƠ</div>
                        <div className="w-16 h-[2px] bg-blue-600 mb-2 rounded-full"></div>
                        <div className="font-black text-blue-700 uppercase text-[14px] sm:text-[16px] tracking-wide drop-shadow-sm">
                            KHOA KỸ THUẬT CƠ KHÍ
                        </div>
                    </div>
                </div>

                <div className="p-8 pt-6">
                    <h3 className="text-center text-lg font-bold text-gray-700 mb-6">{getSystemName()}</h3>

                    {/* NÚT ĐĂNG NHẬP GOOGLE */}
                    <button
                        type="button"
                        onClick={handleGoogleLogin}
                        disabled={loading}
                        className={`w-full bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-bold py-3 px-4 rounded-lg focus:outline-none focus:shadow-outline flex items-center justify-center gap-3 transition-colors mb-6 shadow-sm ${!hasFirebase ? 'opacity-70 grayscale' : ''}`}
                        title={!hasFirebase ? "Cần cấu hình Firebase trong Cài đặt" : ""}
                    >
                        <svg className="w-5 h-5" viewBox="0 0 24 24">
                            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                        </svg>
                        Đăng nhập bằng Email Sinh viên
                    </button>

                    <div className="relative flex py-2 items-center mb-6">
                        <div className="flex-grow border-t border-gray-200"></div>
                        <span className="flex-shrink-0 mx-4 text-gray-400 text-xs uppercase">Hoặc đăng nhập truyền thống</span>
                        <div className="flex-grow border-t border-gray-200"></div>
                    </div>

                    <form onSubmit={handleLogin}>
                        <div className="mb-4">
                            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="username">
                                Tên đăng nhập
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <User className="text-gray-400" size={18} />
                                </div>
                                <input
                                    id="username"
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 transition-colors bg-white text-gray-900"
                                    placeholder="VD: MSSV (CNCD2511...)"
                                />
                            </div>
                        </div>

                        <div className="mb-6">
                            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="password">
                                Mật khẩu
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Lock className="text-gray-400" size={18} />
                                </div>
                                <input
                                    id="password"
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 transition-colors bg-white text-gray-900"
                                    placeholder="VD: 3 số cuối MSSV"
                                />
                            </div>

                            {error && (
                                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg animate-fadeIn text-left">
                                    <div className="flex items-start gap-2">
                                        <AlertCircle size={16} className="text-red-600 shrink-0 mt-0.5" />
                                        <span className="text-sm text-red-700 font-bold">{error}</span>
                                    </div>

                                    {(error.includes("cấu hình Firebase")) ? (
                                        <Link to="/settings" className="mt-2 flex items-center gap-1 text-sm text-blue-600 font-bold underline hover:text-blue-800 bg-blue-50 p-2 rounded">
                                            <Settings size={14} /> Bấm vào đây để cấu hình ngay
                                        </Link>
                                    ) : (
                                        (error.includes("không tồn tại") || error.includes("chưa có dữ liệu")) && (
                                            <div className="mt-3 p-3 bg-orange-50 border border-orange-200 rounded-lg text-xs text-orange-900">
                                                <div className="font-bold flex items-center gap-1 mb-1 text-orange-700">
                                                    <HelpCircle size={14} /> Tài khoản chưa được tạo?
                                                </div>
                                                <p className="mb-1">Nếu bạn nhập đúng MSSV mà vẫn báo lỗi này, hãy thử <b>Đăng nhập bằng Email Sinh viên</b> ở trên để hệ thống tự tạo tài khoản.</p>
                                            </div>
                                        )
                                    )}
                                </div>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-[#2563eb] hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg focus:outline-none focus:shadow-outline flex items-center justify-center gap-2 transition-colors disabled:bg-gray-400"
                        >
                            {loading ? 'Đang kiểm tra...' : <><LogIn size={20} /> Đăng nhập</>}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Login;
