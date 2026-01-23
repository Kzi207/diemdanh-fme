
// @ts-ignore
import { initializeApp, getApps, FirebaseApp } from "firebase/app";
// @ts-ignore
import { getAuth, GoogleAuthProvider, signInWithPopup, Auth } from "firebase/auth";
import { getFirebaseConfig } from "./storage";

// Singleton instances
let app: FirebaseApp | undefined;
let auth: Auth | undefined;
let googleProvider: GoogleAuthProvider | undefined;

/**
 * Kiểm tra xem cấu hình Firebase đã hợp lệ chưa
 */
export const isFirebaseConfigured = (): boolean => {
    const config = getFirebaseConfig();
    return !!(config && config.apiKey && config.authDomain && config.apiKey !== "PASTE_YOUR_API_KEY_HERE");
};

/**
 * Khởi tạo Firebase
 * Trả về true nếu thành công, false nếu thất bại (do thiếu config hoặc lỗi)
 */
export const initFirebase = (): boolean => {
    const config = getFirebaseConfig();

    // 1. Validate Config
    if (!config || !config.apiKey || config.apiKey === "PASTE_YOUR_API_KEY_HERE") {
        console.warn("Firebase chưa được cấu hình hoặc cấu hình không hợp lệ.");
        return false;
    }

    try {
        // 2. Initialize App (Singleton check)
        // Nếu app đã tồn tại trong danh sách getApps() thì lấy app đó, không tạo mới
        if (!getApps().length) {
            app = initializeApp(config);
        } else {
            app = getApps()[0];
        }

        // 3. Initialize Auth
        // QUAN TRỌNG: Truyền biến 'app' vào getAuth(app) để đảm bảo liên kết đúng
        if (app) {
            auth = getAuth(app);
            
            // 4. Config Provider
            googleProvider = new GoogleAuthProvider();
            googleProvider.setCustomParameters({
                prompt: 'select_account'
            });

            console.log("Firebase initialized successfully");
            return true;
        }
        return false;

    } catch (error) {
        console.error("Lỗi khởi tạo Firebase:", error);
        return false;
    }
};

/**
 * Hàm gọi đăng nhập Google Popup
 */
export const signInWithGoogle = async () => {
    // 1. Kiểm tra cấu hình
    if (!isFirebaseConfigured()) {
         throw new Error("Vui lòng vào Cài đặt (biểu tượng bánh răng) để dán mã cấu hình Firebase.");
    }

    // 2. Thử khởi tạo nếu chưa có auth
    if (!auth) {
        const success = initFirebase();
        if (!success) {
            throw new Error("Khởi tạo Firebase thất bại. Vui lòng kiểm tra console (F12) để biết chi tiết lỗi.");
        }
    }
    
    // 3. Kiểm tra lại lần cuối
    if (!auth || !googleProvider) {
         throw new Error("Dịch vụ xác thực chưa sẵn sàng. Hãy thử tải lại trang.");
    }

    try {
        // 4. Thực hiện đăng nhập
        const result = await signInWithPopup(auth, googleProvider);
        return result.user;
    } catch (error: any) {
        console.error("Firebase Auth Error:", error);
        
        if (error.code === 'auth/popup-closed-by-user') {
            return null; // Người dùng tự đóng popup, không tính là lỗi nghiêm trọng
        }
        if (error.code === 'auth/cancelled-popup-request') {
            return null; // Xung đột request, bỏ qua
        }
        if (error.message && error.message.includes("auth has not been registered")) {
             throw new Error("Lỗi phiên bản SDK. Vui lòng nhấn Ctrl+F5 để tải lại trang.");
        }
        
        throw error;
    }
};

// Cố gắng khởi tạo ngay khi file được load (nếu đã có config trong localStorage)
initFirebase();
