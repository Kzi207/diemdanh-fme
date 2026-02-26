import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Shield, Server, Settings, Database, Lock, Unlock, AlertTriangle, CheckCircle, RefreshCw, Save, Info, ArrowLeft } from 'lucide-react';
import { isAdminLoggedIn, adminFetch } from '../services/adminAuth';
import configData from '../config.json';

interface MaintenanceConfig {
  enabled: boolean;
  allowAccess: boolean;
}

interface SystemConfig {
  websiteName: string;
  websiteLogo: string;
  universityName: {
    line1: string;
    line2: string;
  };
  departmentName: string;
  contacts: {
    zalo?: string;
    facebook?: string;
    gmail?: string;
    phone?: string;
  };
  maintenance: MaintenanceConfig;
}

const AdminPanel: React.FC = () => {
  const navigate = useNavigate();
  const [config, setConfig] = useState<SystemConfig>(configData as SystemConfig);
  const [maintenance, setMaintenance] = useState<MaintenanceConfig>(configData.maintenance);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error' | '', text: string }>({ type: '', text: '' });
  const [editedConfig, setEditedConfig] = useState<SystemConfig>(configData as SystemConfig);

  useEffect(() => {
    // Kiểm tra đăng nhập admin
    if (!isAdminLoggedIn()) {
      navigate('/admin/login');
      return;
    }
    
    loadConfig();
  }, [navigate]);

  const loadConfig = async () => {
    try {
      const response = await fetch('./config.json?t=' + Date.now());
      const data = await response.json();
      setConfig(data);
      setEditedConfig(data);
      setMaintenance(data.maintenance);
    } catch (error) {
      console.error('Không thể tải config:', error);
    }
  };

  const handleToggleMaintenance = async (enabled: boolean) => {
    setMaintenance({ ...maintenance, enabled });
  };

  const handleToggleAllowAccess = async (allowAccess: boolean) => {
    setMaintenance({ ...maintenance, allowAccess });
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    setSaveMessage({ type: '', text: '' });

    try {
      // Cập nhật config object với dữ liệu đã chỉnh sửa
      const updatedConfig = {
        ...editedConfig,
        maintenance: maintenance
      };

      // Gửi request để lưu config (sử dụng adminFetch)
      const response = await adminFetch('/admin-api/config/update', {
        method: 'POST',
        body: JSON.stringify(updatedConfig),
      });

      const data = await response.json();

      if (data.success) {
        setSaveMessage({ 
          type: 'success', 
          text: 'Cài đặt đã được lưu thành công!' 
        });
        
        // Reload config để đảm bảo đồng bộ
        setTimeout(() => {
          loadConfig();
        }, 1000);

        // Auto-clear message after 3 seconds
        setTimeout(() => {
          setSaveMessage({ type: '', text: '' });
        }, 3000);
      } else {
        throw new Error(data.error || 'Không thể lưu cấu hình');
      }
    } catch (error: any) {
      console.error('Lỗi khi lưu cấu hình:', error);
      setSaveMessage({ 
        type: 'error', 
        text: error.message || 'Không thể lưu cài đặt. Vui lòng thử lại!' 
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Back Button */}
        <Link
          to="/admin/dashboard"
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-6 transition-colors"
        >
          <ArrowLeft size={20} />
          <span className="font-medium">Quay lại Dashboard</span>
        </Link>

        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-2xl shadow-xl p-8 mb-6 text-white">
          <div className="flex items-center gap-4">
            <div className="bg-white/20 p-4 rounded-xl backdrop-blur-sm">
              <Shield size={40} />
            </div>
            <div>
              <h1 className="text-3xl font-bold mb-2">Quản Trị Hệ Thống</h1>
              <p className="text-white/90">Quản lý cấu hình và bảo trì hệ thống</p>
            </div>
          </div>
        </div>

        {/* Save Message */}
        {saveMessage.text && (
          <div className={`mb-6 p-4 rounded-xl border-2 flex items-center gap-3 ${
            saveMessage.type === 'success' 
              ? 'bg-green-50 border-green-200 text-green-800' 
              : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            {saveMessage.type === 'success' ? (
              <CheckCircle size={24} className="text-green-600" />
            ) : (
              <AlertTriangle size={24} className="text-red-600" />
            )}
            <span className="font-medium">{saveMessage.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Maintenance Mode Card */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="bg-gradient-to-r from-orange-500 to-red-500 text-white px-6 py-4">
              <div className="flex items-center gap-3">
                <Server size={24} />
                <h2 className="text-xl font-bold">Chế Độ Bảo Trì</h2>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Enable/Disable Maintenance */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {maintenance.enabled ? (
                      <Lock className="text-red-500" size={20} />
                    ) : (
                      <Unlock className="text-green-500" size={20} />
                    )}
                    <span className="font-semibold text-gray-800">Trạng thái hệ thống</span>
                  </div>
                  <button
                    onClick={() => handleToggleMaintenance(!maintenance.enabled)}
                    className={`relative inline-flex h-8 w-16 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                      maintenance.enabled 
                        ? 'bg-red-500 focus:ring-red-500' 
                        : 'bg-green-500 focus:ring-green-500'
                    }`}
                  >
                    <span
                      className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                        maintenance.enabled ? 'translate-x-9' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
                <div className={`px-4 py-3 rounded-lg ${
                  maintenance.enabled 
                    ? 'bg-red-50 border border-red-200' 
                    : 'bg-green-50 border border-green-200'
                }`}>
                  <p className={`text-sm font-medium ${
                    maintenance.enabled ? 'text-red-800' : 'text-green-800'
                  }`}>
                    {maintenance.enabled 
                      ? '🔴 Đang trong chế độ bảo trì' 
                      : '🟢 Hệ thống đang hoạt động bình thường'}
                  </p>
                </div>
              </div>

              {/* Allow Access During Maintenance */}
              {maintenance.enabled && (
                <div className="space-y-3 pt-4 border-t border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Info className="text-blue-500" size={20} />
                      <span className="font-semibold text-gray-800">Cho phép truy cập</span>
                    </div>
                    <button
                      onClick={() => handleToggleAllowAccess(!maintenance.allowAccess)}
                      className={`relative inline-flex h-8 w-16 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                        maintenance.allowAccess 
                          ? 'bg-blue-500 focus:ring-blue-500' 
                          : 'bg-gray-300 focus:ring-gray-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                          maintenance.allowAccess ? 'translate-x-9' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                  <div className={`px-4 py-3 rounded-lg ${
                    maintenance.allowAccess 
                      ? 'bg-blue-50 border border-blue-200' 
                      : 'bg-gray-50 border border-gray-200'
                  }`}>
                    <p className={`text-sm ${
                      maintenance.allowAccess ? 'text-blue-800' : 'text-gray-600'
                    }`}>
                      {maintenance.allowAccess 
                        ? 'Người dùng vẫn có thể truy cập trong khi bảo trì' 
                        : 'Chỉ hiển thị màn hình bảo trì'}
                    </p>
                  </div>
                </div>
              )}

              {/* Info Box */}
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <div className="flex gap-3">
                  <AlertTriangle className="text-amber-600 flex-shrink-0" size={20} />
                  <div className="text-sm text-amber-800">
                    <p className="font-semibold mb-1">Lưu ý quan trọng:</p>
                    <ul className="list-disc list-inside space-y-1">
                      <li>Khi bật chế độ bảo trì, người dùng sẽ thấy màn hình thông báo</li>
                      <li>Nếu cho phép truy cập, hệ thống vẫn hoạt động trong khi bảo trì</li>
                      <li><strong>Admin Portal luôn truy cập được</strong> (không bị chặn bởi bảo trì)</li>
                      <li>Nhớ nhấn "Lưu Thay Đổi" để áp dụng cài đặt</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* System Configuration Card */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white px-6 py-4">
              <div className="flex items-center gap-3">
                <Settings size={24} />
                <h2 className="text-xl font-bold">Cấu Hình Hệ Thống</h2>
              </div>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="space-y-4">
                {/* Website Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tên Website</label>
                  <input
                    type="text"
                    value={editedConfig.websiteName}
                    onChange={(e) => setEditedConfig({ ...editedConfig, websiteName: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    placeholder="Tên website"
                  />
                </div>

                {/* Website Logo */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Logo Website (đường dẫn)</label>
                  <input
                    type="text"
                    value={editedConfig.websiteLogo}
                    onChange={(e) => setEditedConfig({ ...editedConfig, websiteLogo: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    placeholder="./logo.png"
                  />
                </div>

                {/* Department Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tên Khoa/Phòng</label>
                  <input
                    type="text"
                    value={editedConfig.departmentName}
                    onChange={(e) => setEditedConfig({ ...editedConfig, departmentName: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    placeholder="Tên khoa/phòng"
                  />
                </div>

                {/* University Name Line 1 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tên Trường (Dòng 1)</label>
                  <input
                    type="text"
                    value={editedConfig.universityName.line1}
                    onChange={(e) => setEditedConfig({ 
                      ...editedConfig, 
                      universityName: { ...editedConfig.universityName, line1: e.target.value }
                    })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    placeholder="Tên trường dòng 1"
                  />
                </div>

                {/* University Name Line 2 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tên Trường (Dòng 2)</label>
                  <input
                    type="text"
                    value={editedConfig.universityName.line2}
                    onChange={(e) => setEditedConfig({ 
                      ...editedConfig, 
                      universityName: { ...editedConfig.universityName, line2: e.target.value }
                    })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    placeholder="Tên trường dòng 2 (tùy chọn)"
                  />
                </div>

                {/* Divider */}
                <div className="pt-2 border-t border-gray-200">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">Thông Tin Liên Hệ</h3>
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">📞 Số Điện Thoại</label>
                  <input
                    type="text"
                    value={editedConfig.contacts.phone || ''}
                    onChange={(e) => setEditedConfig({ 
                      ...editedConfig, 
                      contacts: { ...editedConfig.contacts, phone: e.target.value }
                    })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    placeholder="0123456789"
                  />
                </div>

                {/* Gmail */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">📧 Email</label>
                  <input
                    type="email"
                    value={editedConfig.contacts.gmail || ''}
                    onChange={(e) => setEditedConfig({ 
                      ...editedConfig, 
                      contacts: { ...editedConfig.contacts, gmail: e.target.value }
                    })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    placeholder="email@example.com"
                  />
                </div>

                {/* Facebook */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">👤 Facebook (URL)</label>
                  <input
                    type="text"
                    value={editedConfig.contacts.facebook || ''}
                    onChange={(e) => setEditedConfig({ 
                      ...editedConfig, 
                      contacts: { ...editedConfig.contacts, facebook: e.target.value }
                    })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    placeholder="https://facebook.com/username"
                  />
                </div>

                {/* Zalo */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">💬 Zalo (URL)</label>
                  <input
                    type="text"
                    value={editedConfig.contacts.zalo || ''}
                    onChange={(e) => setEditedConfig({ 
                      ...editedConfig, 
                      contacts: { ...editedConfig.contacts, zalo: e.target.value }
                    })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    placeholder="https://zalo.me/0123456789"
                  />
                </div>
              </div>

              {/* Reload Config Button */}
              <button
                onClick={loadConfig}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium transition-colors mt-4"
              >
                <RefreshCw size={20} />
                Tải Lại Cấu Hình
              </button>
            </div>
          </div>
        </div>

        {/* Save Settings Button */}
        <div className="mt-6 bg-white rounded-xl shadow-lg border border-gray-200 p-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-gray-700">
              <Settings size={24} />
              <div>
                <div className="font-semibold">Áp dụng thay đổi</div>
                <div className="text-sm text-gray-600">Lưu tất cả cài đặt hiện tại</div>
              </div>
            </div>
            <button
              onClick={handleSaveSettings}
              disabled={isSaving}
              className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
            >
              {isSaving ? (
                <>
                  <RefreshCw size={20} className="animate-spin" />
                  Đang lưu...
                </>
              ) : (
                <>
                  <Save size={20} />
                  Lưu Thay Đổi
                </>
              )}
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm opacity-90 mb-1">Trạng Thái</div>
                <div className="text-2xl font-bold">
                  {maintenance.enabled ? 'Bảo trì' : 'Hoạt động'}
                </div>
              </div>
              <Server size={40} className="opacity-80" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm opacity-90 mb-1">Chế Độ</div>
                <div className="text-2xl font-bold">Admin</div>
              </div>
              <Shield size={40} className="opacity-80" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm opacity-90 mb-1">Quyền Truy Cập</div>
                <div className="text-2xl font-bold">
                  {maintenance.allowAccess && maintenance.enabled ? 'Có' : 'Đầy đủ'}
                </div>
              </div>
              {maintenance.enabled && maintenance.allowAccess ? (
                <Unlock size={40} className="opacity-80" />
              ) : (
                <Lock size={40} className="opacity-80" />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
