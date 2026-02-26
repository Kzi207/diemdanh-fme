
import { 
  Student, ClassGroup, Activity, AttendanceRecord, User, 
  Subject, SubjectGrade, DRLScore, GradingPeriod 
} from '../types';

const API_KEY = 'kzi207-khoaktck-cncd2511';
const STORAGE_KEY_URL = 'api_url';
const STORAGE_KEY_USER = 'current_user';
const STORAGE_KEY_FIREBASE = 'firebase_config';

const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyALqNYmM4mwrpgttm9AFmc8sPOIvUMGuUw",
  authDomain: "loign-d92d1.firebaseapp.com",
  projectId: "loign-d92d1",
  storageBucket: "loign-d92d1.firebasestorage.app",
  messagingSenderId: "1027255878750",
  appId: "1:1027255878750:web:566bbbc6b75c30a98160cf",
  measurementId: "G-KRFHT72YJR"
};

// --- UTILS ---
// Hàm loại bỏ dấu tiếng Việt và chuẩn hóa
export const removeAccents = (str: string) => {
  return str.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .trim()
    .toLowerCase();
};

// Hàm tự động tạo email: [chữ cái đầu họ lót][tên][mssv]@student.ctuet.edu.vn
// VD: Lê Khánh Duy, CNCD2511016 -> lkduycncd2511016@student.ctuet.edu.vn
export const generateStudentEmail = (lastName: string, firstName: string, mssv: string): string => {
    // 1. Xử lý Họ Lót: "Lê Khánh" -> ["l", "k"]
    const safeLast = removeAccents(lastName);
    const initials = safeLast.split(/\s+/).map(word => word.charAt(0)).join('');
    
    // 2. Xử lý Tên: 
    const safeFirst = removeAccents(firstName);
    
    // 3. Xử lý MSSV: "CNCD2511016" -> "cncd2511016"
    const safeMssv = mssv.trim().toLowerCase();

    return `${initials}${safeFirst}${safeMssv}@student.ctuet.edu.vn`;
};

// --- CONFIG ---
export const getApiUrl = (): string => {
    const envUrl = (import.meta as any).env?.VITE_API_URL as string | undefined;
    const storedUrl = localStorage.getItem(STORAGE_KEY_URL);
    const baseUrl = storedUrl || envUrl || 'http://localhost:3004';
    return baseUrl.replace(/\/$/, '');
};

export const saveApiConfig = (url: string) => {
  const cleanUrl = url.replace(/\/$/, '');
  localStorage.setItem(STORAGE_KEY_URL, cleanUrl);
};

export const resetApiConfig = () => {
    localStorage.removeItem(STORAGE_KEY_URL);
}

// --- FIREBASE CONFIG ---
export const getFirebaseConfig = (): any => {
    const str = localStorage.getItem(STORAGE_KEY_FIREBASE);
    try {
        return str ? JSON.parse(str) : DEFAULT_FIREBASE_CONFIG;
    } catch { return DEFAULT_FIREBASE_CONFIG; }
};

export const saveFirebaseConfig = (config: any) => {
    localStorage.setItem(STORAGE_KEY_FIREBASE, JSON.stringify(config));
};

// --- SQL CONFIG ---
const STORAGE_KEY_SQL = 'sql_config';

export interface SqlConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

export const getSqlConfig = (): SqlConfig | null => {
  const str = localStorage.getItem(STORAGE_KEY_SQL);
  try {
    return str ? JSON.parse(str) : null;
  } catch {
    return null;
  }
};

export const saveSqlConfig = (config: SqlConfig) => {
  localStorage.setItem(STORAGE_KEY_SQL, JSON.stringify(config));
};


// --- CORE API ---
async function fetchAPI(endpoint: string, method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET', body?: any): Promise<any> {
  const baseUrl = getApiUrl();
  if (!baseUrl) throw new Error("Chưa cấu hình API URL");

  // Removed apikey from URL query
  const url = `${baseUrl}/${endpoint}`;
  
  const options: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY // Add API Key to Headers
    },
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  try {
      const res = await fetch(url, options);
      if (!res.ok) {
          const errText = await res.text();
          throw new Error(`Server Error (${res.status}): ${errText}`);
      }
      return await res.json();
  } catch (e) {
      console.error("Fetch Error:", e);
      throw e;
  }
}

export const checkSystemStatus = async (): Promise<{ status: string; message: string }> => {
    try {
        const res = await fetch(`${getApiUrl()}/status`);
        if (res.ok) return { status: 'ok', message: 'Kết nối thành công' };
        return { status: 'error', message: 'Lỗi Server (Không phản hồi)' };
    } catch (e) {
        return { status: 'error', message: 'Không thể kết nối (Kiểm tra URL/Mạng)' };
    }
}

// --- AUTH ---
export const isLoggedIn = (): boolean => {
  return !!localStorage.getItem(STORAGE_KEY_USER);
};

export const getCurrentUser = (): User | null => {
  const str = localStorage.getItem(STORAGE_KEY_USER);
  return str ? JSON.parse(str) : null;
};

export const login = async (username: string, pass: string): Promise<{ success: boolean; message?: string; user?: User }> => {
  try {
      const users = await fetchAPI('users');
      const user = users.find((u: User) => u.username.toLowerCase() === username.toLowerCase() && u.password === pass);
      
      if (user) {
          localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
          return { success: true, user };
      }
      return { success: false, message: 'Sai tên đăng nhập hoặc mật khẩu' };
  } catch (e) {
      return { success: false, message: 'Lỗi kết nối Server' };
  }
};

export const loginWithGoogleAccount = async (email: string, fullName: string): Promise<{ success: boolean; message?: string; user?: User }> => {
    try {
        // 1. Kiểm tra domain (Cho phép @ctuet.edu.vn và @student.ctuet.edu.vn)
        if (!email.endsWith('ctuet.edu.vn')) {
            return { success: false, message: 'Chỉ chấp nhận email trường (@ctuet.edu.vn hoặc @student.ctuet.edu.vn)' };
        }

        // 2. Tìm user trong DB bằng email trước (chính xác nhất)
        const users = await getUsers();
        let user = users.find((u: User) => u.email === email);

        // 3. Nếu không tìm thấy bằng email, thử tìm bằng MSSV trích xuất từ email
        if (!user) {
            // Logic: Email dạng "lkduycncd2511016@..." -> tìm "cncd2511016"
            // Regex: Tìm chuỗi bắt đầu bằng ít nhất 1 chữ cái và theo sau là số, nằm ở cuối local part
            const localPart = email.split('@')[0];
            const mssvMatch = localPart.match(/([a-zA-Z]+\d+)$/);
            
            let extractedMssv = '';
            // Nếu format là lkduycncd... thì ta cần trích xuất phần CNCD...
            // Logic mới: Tìm chuỗi có dạng (Ký tự + Số) dài nhất có thể là MSSV
            // Thử regex tìm MSSV chuẩn (ví dụ CNCD, DCCN...)
            const codeMatch = localPart.match(/([a-zA-Z]{4}\d+)/); // Tìm 4 chữ cái + số (VD: CNCD25...)
            
            if (codeMatch) {
                extractedMssv = codeMatch[0].toUpperCase();
            } else if (mssvMatch) {
                extractedMssv = mssvMatch[0].toUpperCase(); 
            } else {
                 // Fallback: Tìm số cuối cùng
                 const numMatch = localPart.match(/(\d+)$/);
                 if (numMatch) extractedMssv = numMatch[0]; // Có thể sai nếu chỉ có số
            }

            if (extractedMssv) {
                user = users.find((u: User) => u.username.toUpperCase() === extractedMssv);
                
                // Nếu tìm thấy user bằng MSSV nhưng chưa có email -> Cập nhật email
                if (user && !user.email) {
                    user.email = email;
                    await updateUser(user);
                }
            }
        }

        // 4. Nếu vẫn không tìm thấy -> Tạo mới (trường hợp chưa nhập danh sách lớp)
        if (!user) {
            // Cố gắng tìm thông tin sinh viên từ bảng students (có thể admin đã nhập SV nhưng chưa tạo TK)
            const studentsList = await getStudents();
            
            // Logic trích xuất MSSV lại lần nữa để tìm trong bảng students
            const localPart = email.split('@')[0];
            const codeMatch = localPart.match(/([a-zA-Z]{4}\d+)/);
            let mssv = codeMatch ? codeMatch[0].toUpperCase() : localPart.toUpperCase();

            const existingStudentInfo = studentsList.find(s => s.id.toUpperCase() === mssv);
            
            // Tạo mật khẩu mặc định (3 số cuối)
            const defaultPass = mssv.length > 3 ? mssv.slice(-3) : mssv;

            user = {
                username: mssv,
                password: defaultPass, 
                name: existingStudentInfo ? `${existingStudentInfo.lastName} ${existingStudentInfo.firstName}` : fullName,
                role: 'student',
                classId: existingStudentInfo ? existingStudentInfo.classId : '',
                email: email
            };
            await createUser(user);
        }

        localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
        return { success: true, user };

    } catch (e: any) {
        console.error("Google Login Logic Error:", e);
        return { success: false, message: e.message || 'Lỗi xử lý đăng nhập Google' };
    }
};

export const logout = () => {
  localStorage.removeItem(STORAGE_KEY_USER);
};

export const changePassword = async (username: string, newPassword: string): Promise<void> => {
    await fetchAPI('change-password', 'POST', { username, newPassword });
    const currentUser = getCurrentUser();
    if (currentUser && currentUser.username === username) {
        currentUser.password = newPassword;
        localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(currentUser));
    }
}

// --- CLASSES ---
export const getClasses = async (): Promise<ClassGroup[]> => fetchAPI('classes');
export const createClass = async (cls: ClassGroup): Promise<void> => fetchAPI('classes', 'POST', cls);
export const updateClass = async (id: string, name: string): Promise<void> => fetchAPI('classes', 'PUT', { id, name });
export const deleteClass = async (id: string): Promise<void> => {
    // Get all students in the class first
    const classStudents = await getStudents(id);
    
    // Delete all students in the class
    for (const student of classStudents) {
        await deleteStudent(student.id);
    }
    
    // Delete the class itself
    await fetchAPI(`classes?id=${id}`, 'DELETE', { id });
};

// --- STUDENTS ---
export const getStudents = async (classId?: string): Promise<Student[]> => {
    return fetchAPI(classId ? `students?classId=${classId}` : 'students');
};

export const importStudents = async (students: Student[]): Promise<void> => {
    await fetchAPI('students', 'POST', students);
};

export const createStudent = async (student: Student): Promise<void> => {
    await fetchAPI('students', 'POST', student);
};

export const updateStudent = async (student: Partial<Student> & { id: string }): Promise<void> => {
    await fetchAPI('students', 'PUT', student);
};

export const deleteStudent = async (id: string): Promise<void> => {
    await fetchAPI(`students?id=${encodeURIComponent(id)}`, 'DELETE', { id });
};

// --- USERS ---
export const getUsers = async (): Promise<User[]> => fetchAPI('users');
export const createUser = async (user: User): Promise<void> => fetchAPI('users', 'POST', user);
export const updateUser = async (user: User): Promise<void> => fetchAPI('users', 'PUT', user);
export const deleteUser = async (username: string): Promise<void> => fetchAPI(`users?username=${username}`, 'DELETE', { username });

export const createUsersBatch = async (users: User[]): Promise<{ success: boolean; count: number }> => {
    return fetchAPI('users-batch', 'POST', users);
}

export const resetUsersBatch = async (users: User[]): Promise<{ success: boolean; count: number }> => {
    return fetchAPI('users-reset-pass', 'POST', users);
}

// --- SUBJECTS ---
export const getSubjects = async (): Promise<Subject[]> => fetchAPI('subjects');
export const createSubject = async (sub: Subject): Promise<void> => fetchAPI('subjects', 'POST', sub);
export const updateSubject = async (sub: Subject): Promise<void> => fetchAPI('subjects', 'PUT', sub);
export const deleteSubject = async (id: string): Promise<void> => fetchAPI(`subjects?id=${id}`, 'DELETE', { id });

// --- ATTENDANCE SUBJECTS (Môn học cho điểm danh) ---
export const getAttendanceSubjects = async (): Promise<any[]> => fetchAPI('attendance-subjects');
export const createAttendanceSubject = async (sub: { id: string; name: string; classId: string; semester?: string }): Promise<void> => fetchAPI('attendance-subjects', 'POST', sub);
export const updateAttendanceSubject = async (sub: { id: string; name: string; classId: string; semester?: string }): Promise<void> => fetchAPI('attendance-subjects', 'PUT', sub);
export const deleteAttendanceSubject = async (id: string): Promise<void> => fetchAPI(`attendance-subjects?id=${id}`, 'DELETE', { id });

// --- GPA SUBJECTS (Môn học cho tính điểm) ---
export const getGPASubjects = async (): Promise<Subject[]> => fetchAPI('gpa-subjects');
export const createGPASubject = async (sub: Subject): Promise<void> => fetchAPI('gpa-subjects', 'POST', sub);
export const updateGPASubject = async (sub: Subject): Promise<void> => fetchAPI('gpa-subjects', 'PUT', sub);
export const deleteGPASubject = async (id: string): Promise<void> => fetchAPI(`gpa-subjects?id=${id}`, 'DELETE', { id });

// --- ACTIVITIES ---
export const getActivities = async (): Promise<Activity[]> => fetchAPI('activities');
export const createActivity = async (act: Activity): Promise<void> => fetchAPI('activities', 'POST', act);
export const deleteActivity = async (id: string): Promise<void> => fetchAPI(`activities?id=${id}`, 'DELETE', { id });

// --- ATTENDANCE ---
export const getAttendance = async (activityId?: string): Promise<AttendanceRecord[]> => {
    return fetchAPI(activityId ? `attendance?activityId=${activityId}` : 'attendance');
};

export const markAttendance = async (activityId: string, studentId: string): Promise<{ status: 'success' | 'already_present' | 'student_not_found'; student?: Student }> => {
    const allStudents = await getStudents();
    const student = allStudents.find(s => s.id === studentId);
    if (!student) return { status: 'student_not_found' };

    const attendance = await getAttendance(activityId);
    if (attendance.some(a => a.studentId === studentId)) {
        return { status: 'already_present', student };
    }

    const record: AttendanceRecord = {
        id: `${activityId}_${studentId}`,
        activityId,
        studentId,
        timestamp: new Date().toISOString()
    };
    await fetchAPI('attendance', 'POST', record);
    return { status: 'success', student };
};

export const deleteAttendance = async (activityId: string, studentId: string): Promise<void> => {
    const id = `${activityId}_${studentId}`;
    await fetchAPI(`attendance?id=${id}`, 'DELETE', { id });
};

// --- GRADES ---
export const getGrades = async (subjectId?: string): Promise<SubjectGrade[]> => {
    return fetchAPI(subjectId ? `grades?subjectId=${subjectId}` : 'grades');
}
export const saveGrade = async (grade: SubjectGrade): Promise<void> => {
    await fetchAPI('grades', 'POST', grade);
}

// --- DRL ---
export const getGradingPeriods = async (): Promise<GradingPeriod[]> => fetchAPI('grading_periods');
export const createGradingPeriod = async (p: GradingPeriod): Promise<void> => fetchAPI('grading_periods', 'POST', p);
export const updateGradingPeriod = async (p: GradingPeriod): Promise<void> => fetchAPI('grading_periods', 'PUT', p);
export const deleteGradingPeriod = async (id: string): Promise<void> => fetchAPI(`grading_periods?id=${id}`, 'DELETE', { id });

export const getDRLScores = async (): Promise<DRLScore[]> => fetchAPI('drl_scores');
export const saveDRLScore = async (score: DRLScore): Promise<void> => fetchAPI('drl_scores', 'POST', score);

// --- FILE UPLOAD ---
export const uploadProofImage = async (file: File, studentId: string, category: string): Promise<string> => {
    const reader = new FileReader();
    return new Promise((resolve, reject) => {
        reader.onload = async () => {
             try {
                 const base64 = reader.result as string;
                 const res = await fetchAPI('upload', 'POST', {
                     fileName: file.name,
                     fileData: base64,
                     studentId,
                     category
                 });
                 if (res.url_anh) resolve(res.url_anh);
                 else reject(new Error("Upload failed"));
             } catch (e) { reject(e); }
        };
        reader.onerror = (e) => reject(e);
        reader.readAsDataURL(file);
    });
};

export const deleteProofImage = async (studentId: string, category: string): Promise<void> => {
    await fetchAPI(`delimg?tk_sv=${studentId}&muc_danh_gia=${category}`, 'GET');
}
