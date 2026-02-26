import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';

const NotFound: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
      <div className="text-center max-w-2xl mx-auto px-4">
        {/* 404 Number */}
        <div className="mb-6">
          <h1 className="text-9xl md:text-[180px] font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-400 to-indigo-400">
            404
          </h1>
        </div>

        {/* Title */}
        <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
          Trang không tồn tại
        </h2>

        {/* Description */}
        <p className="text-white/80 text-lg mb-8">
          Xin lỗi, trang bạn đang tìm kiếm không tồn tại hoặc đã bị di chuyển.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 text-white rounded-xl font-semibold transition-all"
          >
            <ArrowLeft size={20} />
            Quay lại
          </button>
          
          <button
            onClick={() => navigate('/')}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-semibold transition-all shadow-lg"
          >
            <Home size={20} />
            Về trang chủ
          </button>
        </div>

        {/* Additional Info */}
        <div className="mt-12 pt-8 border-t border-white/10">
          <p className="text-white/60 text-sm">
            Nếu bạn nghĩ đây là lỗi, vui lòng liên hệ quản trị viên
          </p>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
