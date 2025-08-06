package vn.doan;
import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import org.json.JSONArray;
import org.json.JSONObject;

import java.sql.*;
import java.text.Normalizer;
import java.time.format.DateTimeFormatter;
import java.util.*;

interface sql_manager {
    // xài chung
    void printAllData();
    void insertSampleData();
    boolean checkLoginFromDatabase(String username_s, String password_s, boolean isAdmin);

    //admin
    void CreateAdmin();
    //user
    void CreateUser();
    boolean insertUser(String username_s, String password_s, String email, int age, String occupation,
                       String major, String FavoriteGenres);
    boolean resetPassword(String username_s, String email, String newPassword);
    String getUserInfoAsJson(String username_s);
    String suggestBooksForUser(String username_s);
        //book
    void CreateAndResetDatabase();
    boolean insertBook(
            String title,
            String description,
            String author,
            String genre,
            String tags,
            String targetAudience,
            String ageRange,
            String difficulty,
            String imageUrl);

    boolean deleteBookById(int id);
    boolean updateBook(
            String id,
            String title,
            String description,
            String author,
            String genre,
            String tags,
            String targetAudience,
            String ageRange,
            String difficulty,
            String imageUrl);
     int getTotalBooks();// tổng số sách
    }
public class sql_function implements sql_manager{
    private static final String jdbcURL = System.getenv("DB_URL");
    private static final String username = System.getenv("DB_USER");
    private static final String password = System.getenv("DB_PASSWORD");
    function f = new function();

    public void CreateAdmin() {
        String dropbook = "DROP TABLE IF EXISTS admin";
        String createAdmin = """
    CREATE TABLE admin (
        id INT PRIMARY KEY AUTO_INCREMENT,
        username VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        email VARCHAR(255)
    );
    """;

        try (Connection connection = DriverManager.getConnection(jdbcURL, username, password);
             Statement statement = connection.createStatement()) {
            statement.executeUpdate(dropbook);

            System.out.println("Dropped existing tables admin successfully!");
            // Tạo lại bảng
            statement.executeUpdate(createAdmin);
            System.out.println("Created table admin successfully!");

        } catch (SQLException e) {
            e.printStackTrace();
            f.logException(e); // Hàm ghi log của bạn
        }
    }

    public void CreateUser() {
        String dropbook = "DROP TABLE IF EXISTS user";
        String createAccount = """
    CREATE TABLE user (
        id INT PRIMARY KEY AUTO_INCREMENT,
        username VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        email VARCHAR(255),
        age INT,
        occupation VARCHAR(255),
        major VARCHAR(255),
        favorite_genres TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    """;

        try (Connection connection = DriverManager.getConnection(jdbcURL, username, password);
             Statement statement = connection.createStatement()) {

            statement.executeUpdate(dropbook);

            System.out.println("Dropped existing tables user successfully!");

            // Tạo lại bảng
            statement.executeUpdate(createAccount);
            System.out.println("Created table user successfully!");

        } catch (SQLException e) {
            e.printStackTrace();
            f.logException(e); // Ghi log lỗi
        }
    }

    public void CreateAndResetDatabase() {
        String dropbook = "DROP TABLE IF EXISTS book";
        String createBooks = """
                CREATE TABLE book (
                    id              INT AUTO_INCREMENT PRIMARY KEY,
                    title           TEXT NOT NULL,
                    description     TEXT,
                    author          TEXT NOT NULL,
                    genre           TEXT,               -- Thể loại do AI phân loại
                    tags            TEXT,                       -- Các từ khóa ví dụ: "pháp y, trinh thám, bí ẩn"
                    target_audience VARCHAR(100),               -- Ví dụ: học sinh, sinh viên, người lớn
                    age_range       VARCHAR(20),                -- Ví dụ: "13-17", "18-25"
                    difficulty      VARCHAR(50),                -- Dễ, Trung bình, Nâng cao
                    image_url       VARCHAR(500)               -- URL ảnh bìa sách (link online hoặc từ server)
                );
        """;
        try (Connection connection = DriverManager.getConnection(jdbcURL, username, password);
             Statement statement = connection.createStatement()) {

//            // Xóa bảng nếu tồn tại
            statement.executeUpdate(dropbook);
            System.out.println("Dropped existing tables book successfully!");

            // Tạo lại bảng
            statement.executeUpdate(createBooks);
            System.out.println("Created tables book successfully!");

        } catch (SQLException e) {
e.printStackTrace();
            f.logException(e);
        }
    }
///
public static String removeAccents(String input) {
    if (input == null) return "";
    String normalized = Normalizer.normalize(input, Normalizer.Form.NFD);
    return normalized.replaceAll("\\p{InCombiningDiacriticalMarks}+", "").toLowerCase();
}

    public String suggestBooksForUser(String username_s) {

        String userJson = getUserInfoAsJson(username_s);
        if (userJson == null) {
//            System.out.println("⚠️ Không tìm thấy thông tin người dùng!");
            return "[]";
        }

//        System.out.println("📦 Thông tin người dùng JSON: " + userJson);

        JSONObject user = new JSONObject(userJson);
        int age = user.getInt("age");
        String occupation = removeAccents(user.optString("occupation", ""));
        String major = removeAccents(user.optString("major", ""));
        String favoriteGenresStr = user.optString("favorite_genres", "");
        String[] favoriteGenres = favoriteGenresStr.split("\\s*,\\s*");
        for (int i = 0; i < favoriteGenres.length; i++) {
            favoriteGenres[i] = removeAccents(favoriteGenres[i]);
        }

//        System.out.println("🧠 Tuổi: " + age);
//        System.out.println("🎓 Nghề nghiệp (chuẩn hóa): " + occupation);
//        System.out.println("🏫 Chuyên ngành (chuẩn hóa): " + major);
//        System.out.println("💖 Thể loại yêu thích: " + Arrays.toString(favoriteGenres));

        String sql = "SELECT * FROM book";

        try (Connection conn = DriverManager.getConnection(jdbcURL, username, password);
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            ResultSet rs = stmt.executeQuery();
            JSONArray resultArray = new JSONArray();

//            int totalBooks = 0;
//            int matchedBooks = 0;

            while (rs.next()) {
//                totalBooks++;

                String title = rs.getString("title");
                String ageRange = rs.getString("age_range");
                String rawTargetAudience = rs.getString("target_audience");
                String rawGenre = rs.getString("genre");
                String rawTags = rs.getString("tags");

                String targetAudience = rawTargetAudience == null ? "" : removeAccents(rawTargetAudience);
                String genre = rawGenre == null ? "" : removeAccents(rawGenre);
                String tags = rawTags == null ? "" : removeAccents(rawTags);

//                System.out.println("\n📘 === Kiểm tra sách #" + totalBooks + ": " + title + " ===");
//                System.out.println("🔹 Age Range: " + ageRange);
//                System.out.println("🔹 Genre: " + genre);
//                System.out.println("🔹 Tags: " + tags);
//                System.out.println("🔹 Target Audience: " + targetAudience);

                // --- Kiểm tra độ tuổi
                boolean ageMatched = false;

                if (ageRange == null || ageRange.isEmpty()) {
                    ageMatched = true;
                } else if (ageRange.contains("-")) {
                    // Trường hợp khoảng tuổi: chỉ khớp nếu nằm trong khoảng
                    String[] parts = ageRange.split("-");
                    if (parts.length == 2) {
                        try {
                            int min = Integer.parseInt(parts[0].trim());
                            int max = Integer.parseInt(parts[1].trim());
                            if (age >= min && age <= max) ageMatched = true;
                        } catch (NumberFormatException e) {
                           // System.out.println("⚠️ Không thể parse age range: " + ageRange);
                        }
                    }
                } else {
                    // Trường hợp "18+" hoặc chỉ số như "12"
                    try {
                        String cleaned = ageRange.trim().replace("+", "");
                        int min = Integer.parseInt(cleaned);
                        if (age >= min) ageMatched = true;
                    } catch (NumberFormatException e) {
                       // System.out.println("⚠️ Không thể parse age range kiểu '18+' hoặc '12': " + ageRange);
                    }
                }


                int optionalCriteriaMatched = 0;

                if (!occupation.isEmpty() && targetAudience.contains(occupation)) {
                    optionalCriteriaMatched++;
                }

                if (!major.isEmpty() && tags.contains(major)) {
                    optionalCriteriaMatched++;
                }

                boolean genreMatched = false;
                for (String fav : favoriteGenres) {
                    if (genre.contains(fav) || tags.contains(fav)) {
                        optionalCriteriaMatched++;
                        genreMatched = true;
                     //   System.out.println("✔️ Thể loại yêu thích KHỚP với: " + fav);
                        break;
                    }
                }
                if (!genreMatched) {
                  //  System.out.println("❌ Không khớp thể loại yêu thích.");
                }

                if (ageMatched && optionalCriteriaMatched >= 1) {
                    //matchedBooks++;
                    JSONObject bookJson = new JSONObject();
                    bookJson.put("id", rs.getInt("id"));
                    bookJson.put("title", rs.getString("title"));
                    bookJson.put("description", rs.getString("description"));
                    bookJson.put("author", rs.getString("author"));
                    bookJson.put("genre", rawGenre);
                    bookJson.put("tags", rawTags);
                    bookJson.put("targetAudience", rawTargetAudience);
                    bookJson.put("ageRange", ageRange);
                    bookJson.put("difficulty", rs.getString("difficulty"));
                    bookJson.put("imageUrl", rs.getString("image_url"));
                    resultArray.put(bookJson);

                   // System.out.println("✅ → SÁCH ĐƯỢC GỢI Ý");
                } else {
                   // System.out.println("❌ → KHÔNG GỢI Ý sách này");
                }
            }

           // System.out.println("\n🎯 KẾT QUẢ: Có " + matchedBooks + " / " + totalBooks + " sách được gợi ý.");
            return resultArray.toString();

        } catch (SQLException e) {
           // System.out.println("❌ Lỗi SQL:");
            e.printStackTrace();
            f.logException(e);
            return "[]";
        }
    }


    public void insertSampleData() {
    String insertAdmins = """
        INSERT INTO admin (username, password, email) VALUES
        ('admin1', '123', 'admin1@example.com'),
                ('admin2', '123', 'admin2@example.com'),
        ('admin3', '123', 'admin3@example.com');
    """;

    String insertUsers = """
        INSERT INTO user (username, password, email, age, occupation, major, favorite_genres) VALUES
        ('user1', 'pass1', 'user1@example.com', 20, 'Học sinh', 'Khoa học máy tính', 'Khoa học, Kỹ năng sống'),
        ('user2', 'pass2', 'user2@example.com', 30, 'kỹ sư', 'Điện - Cơ khí', 'Trinh thám, Hư cấu'),
        ('user3', 'pass3', 'user3@example.com', 25, 'Nhà thiết kế', 'Vẽ và thiết kế', 'Tiểu thuyết, Lịch sử'),
        ('user4', 'pass4', 'user4@example.com', 18, 'Sinh viên', 'Ngôn ngữ học', 'Tình yêu, Văn học cổ điển'),
                ('user5', 'pass5', 'user5@example.com', 22, 'Sinh viên', 'Y học', 'Kỹ năng sống, Tâm lý học'),
                ('user6', 'pass6', 'user6@example.com', 35, 'Giáo viên', 'Giáo dục', 'Giáo dục, Khoa học xã hội'),
                ('user7', 'pass7', 'user7@example.com', 40, 'Doanh nhân', 'Quản trị kinh doanh', 'Kinh doanh, Phát triển bản thân'),
                ('user8', 'pass8', 'user8@example.com', 28, 'Lập trình viên', 'Khoa học máy tính', 'Kỹ thuật, Khoa học viễn tưởng'),
                ('user9', 'pass9', 'user9@example.com', 32, 'Bác sĩ', 'Y học', 'Y học, Tâm linh'),
                ('user10', 'pass10', 'user10@example.com', 45, 'Nhà báo', 'Truyền thông', 'Chính trị, Phóng sự, Lịch sử'),
                ('user11', 'pass11', 'user11@example.com', 27, 'Luật sư', 'Luật', 'Trinh thám, Pháp luật'),
                ('user12', 'pass12', 'user12@example.com', 19, 'Sinh viên', 'Tâm lý học', 'Tình yêu, Tự truyện'),
                ('user13', 'pass13', 'user13@example.com', 24, 'Thợ ảnh', 'Thiết kế đa phương tiện', 'Tiểu thuyết, Nghệ thuật'),
                ('user14', 'pass14', 'user14@example.com', 38, 'Kế toán', 'Tài chính', 'Tài chính, Kinh tế học'),
                ('user15', 'pass15', 'user15@example.com', 33, 'Người nội trợ', 'Nội trợ', 'Gia đình, Nấu ăn'),
                ('user16', 'pass16', 'user16@example.com', 50, 'Hưu trí', 'Tự do', 'Lịch sử, Văn hóa Việt Nam'),
                ('user17', 'pass17', 'user17@example.com', 21, 'Sinh viên', 'Công nghệ thông tin', 'Hư cấu, Phiêu lưu, Manga'),
                ('user18', 'pass18', 'user18@example.com', 26, 'Nhà nghiên cứu', 'Xã hội học', 'Tâm lý học, Khoa học xã hội'),
                ('user19', 'pass19', 'user19@example.com', 29, 'Kỹ sư xây dựng', 'Xây dựng', 'Hành động, Trinh thám'),
                ('user20', 'pass20', 'user20@example.com', 31, 'Nhà văn', 'Văn học', 'Tiểu thuyết, Tình cảm, Giả tưởng'),
                ('user21', 'pass21', 'user21@example.com', 23, 'Sinh viên', 'Thiết kế thời trang', 'Nghệ thuật, Lối sống'),
                ('user22', 'pass22', 'user22@example.com', 36, 'Marketing', 'Kinh tế & Marketing', 'Tâm lý hành vi, Thuyết trình'),
                ('user23', 'pass23', 'user23@example.com', 41, 'Giám đốc', 'Quản lý dự án', 'Kỹ năng lãnh đạo, Chiến lược'),
                ('user24', 'pass24', 'user24@example.com', 16, 'học sinh', 'Toán học', 'Phiêu lưu, Khoa học viễn tưởng'),
                        ('user25', 'pass25', 'user25@example.com', 17, 'học sinh', 'Vật lý', 'Kỹ thuật, Khoa học'),
                        ('user26', 'pass26', 'user26@example.com', 20, 'Sinh viên', 'Ngôn ngữ Anh', 'Tình cảm, Văn học hiện đại'),
                        ('user27', 'pass27', 'user27@example.com', 23, 'Sinh viên', 'Khoa học dữ liệu', 'Công nghệ, Giả tưởng'),
                        ('user28', 'pass28', 'user28@example.com', 26, 'Nhân viên văn phòng', 'Quản trị nhân sự', 'Phát triển bản thân, Tâm lý học'),
                        ('user29', 'pass29', 'user29@example.com', 30, 'Kỹ sư phần mềm', 'Công nghệ thông tin', 'Kỹ năng mềm, Lập trình'),
                        ('user30', 'pass30', 'user30@example.com', 33, 'Giáo viên tiểu học', 'Giáo dục học', 'Thiếu nhi, Kỹ năng sống'),
                        ('user31', 'pass31', 'user31@example.com', 35, 'Tư vấn viên', 'Tâm lý học', 'Tâm lý, Sức khỏe tinh thần'),
                        ('user32', 'pass32', 'user32@example.com', 38, 'Nhân viên ngân hàng', 'Tài chính - Ngân hàng', 'Kinh tế, Kỹ năng tài chính'),
                        ('user33', 'pass33', 'user33@example.com', 40, 'Biên tập viên', 'Ngữ văn', 'Tiểu thuyết, Hồi ký'),
                        ('user34', 'pass34', 'user34@example.com', 43, 'Nghệ sĩ', 'Nghệ thuật biểu diễn', 'Tự truyện, Văn hóa'),
                        ('user35', 'pass35', 'user35@example.com', 45, 'Nhà nghiên cứu', 'Lịch sử', 'Lịch sử, Tư tưởng chính trị'),
                        ('user36', 'pass36', 'user36@example.com', 48, 'Bác sĩ', 'Y khoa', 'Y học, Tâm linh, Chữa lành'),
                        ('user37', 'pass37', 'user37@example.com', 50, 'Doanh nhân', 'Quản trị kinh doanh', 'Chiến lược, Kinh doanh'),
                        ('user38', 'pass38', 'user38@example.com', 53, 'Kỹ sư điện', 'Cơ điện tử', 'Công nghệ, Sáng chế'),
                        ('user39', 'pass39', 'user39@example.com', 56, 'Giáo viên hưu trí', 'Giáo dục', 'Hồi ký, Giáo dục, Lịch sử'),
                        ('user40', 'pass40', 'user40@example.com', 58, 'Nội trợ', 'Gia đình & Xã hội', 'Ẩm thực, Lối sống, Gia đình'),
                        ('user41', 'pass41', 'user41@example.com', 60, 'Hưu trí', 'Tự do', 'Triết học, Tâm linh, Văn hóa dân gian'),
                        ('user42', 'pass42', 'user42@example.com', 19, 'Sinh viên', 'Thiết kế đồ họa', 'Truyện tranh, Sáng tạo'),
                        ('user43', 'pass43', 'user43@example.com', 21, 'Sinh viên', 'Truyền thông số', 'Mạng xã hội, Sáng tạo nội dung'),
                ('user44', 'pass44', 'user44@example.com', 8, 'học sinh', 'Toán cơ bản', 'Truyện tranh, Thiếu nhi'),
                        ('user45', 'pass45', 'user45@example.com', 9, 'học sinh', 'Khoa học tự nhiên', 'Phiêu lưu, Truyện cổ tích'),
                        ('user46', 'pass46', 'user46@example.com', 10, 'học sinh', 'Tiếng Việt', 'Truyện tranh, Kỹ năng sống'),
                        ('user47', 'pass47', 'user47@example.com', 11, 'học sinh', 'Lịch sử', 'Khám phá, Truyện tranh khoa học'),
                        ('user48', 'pass48', 'user48@example.com', 12, 'học sinh', 'Toán nâng cao', 'Thiếu nhi, Phiêu lưu'),
                        ('user49', 'pass49', 'user49@example.com', 13, 'học sinh', 'Văn học thiếu nhi', 'Tình bạn, Trinh thám tuổi teen'),
                        ('user50', 'pass50', 'user50@example.com', 14, 'học sinh', 'Sinh học', 'Khoa học, Tâm lý tuổi teen'),
                        ('user51', 'pass51', 'user51@example.com', 15, 'học sinh', 'Lịch sử thế giới', 'Lịch sử, Truyện viễn tưởng'),
                        ('user52', 'pass52', 'user52@example.com', 16, 'học sinh', 'Vật lý', 'Giả tưởng, Kỹ thuật cơ bản'),
                        ('user53', 'pass53', 'user53@example.com', 17, 'học sinh', 'Hóa học', 'Khoa học viễn tưởng, Tình yêu tuổi học trò'),
                        ('user54', 'pass54', 'user54@example.com', 18, 'Sinh viên', 'Tâm lý học', 'Tình cảm, Phát triển bản thân'),
                        ('user55', 'pass55', 'user55@example.com', 18, 'Sinh viên', 'Kinh tế', 'Tư duy phản biện, Kỹ năng sống'),
                        ('user56', 'pass56', 'user56@example.com', 19, 'Sinh viên', 'Quản trị kinh doanh', 'Kinh doanh, Tiểu thuyết'),
                        ('user57', 'pass57', 'user57@example.com', 19, 'Sinh viên', 'Thiết kế đồ họa', 'Nghệ thuật, Truyện tranh'),
                        ('user58', 'pass58', 'user58@example.com', 20, 'Sinh viên', 'Khoa học máy tính', 'Công nghệ, Lập trình'),
                        ('user59', 'pass59', 'user59@example.com', 20, 'Sinh viên', 'Ngoại ngữ', 'Du lịch, Văn học thế giới'),
                        ('user60', 'pass60', 'user60@example.com', 13, 'Học sinh', 'Địa lý', 'Truyện phiêu lưu, Khám phá thiên nhiên'),
                        ('user61', 'pass61', 'user61@example.com', 14, 'Học sinh', 'Tin học', 'Lập trình cơ bản, Khoa học máy tính'),
                        ('user62', 'pass62', 'user62@example.com', 10, 'Học sinh', 'Nghệ thuật', 'Tô màu, Vẽ, Truyện cổ tích'),
                        ('user63', 'pass63', 'user63@example.com', 15, 'Học sinh', 'Ngữ văn', 'Tình yêu học trò, Tiểu thuyết nhẹ nhàng')
           
                ;
    """;

//    String insertBooks = """
//        INSERT INTO book (title, description, author, genre, tags, target_audience, age_range, difficulty, image_url) VALUES
//        (
//            'Sự Im Lặng Của Bầy Cừu',
//            'Một tiểu thuyết trinh thám nổi tiếng với nhân vật bác sĩ Hannibal Lecter.',
//            'Thomas Harris',
//            'Trinh thám',
//            'tội phạm, tâm lý, phá án',
//            'người lớn',
//            '18-35',
//            'Nâng cao',
//            'https://down-vn.img.susercontent.com/file/6c3532cfe57832578580394f9136725a'
//
//        ),
//        (
//        'Sherlock Holmes – Sir Arthur Conan Doyle',
//        'Thám tử thiên tài Sherlock Holmes cùng trợ lý Dr. Watson phá giải những vụ án hóc búa nhất ở nước Anh. Các cuộc rượt đuổi, cải trang, đấu trí và đụng độ với tội phạm – đặc biệt là kẻ thù số 1 Moriarty – mang đến sự kịch tính và hành động thông minh.',
//        'Sherlock Holmes – Sir Arthur Conan Doyle',
//        'Trinh thám',
//        'thám tử, sherlock holmes, dr. watson, vụ án, hóc búa, anh, rượt đuổi, cải trang, đấu trí, đối đầu, tội phạm, moriarty, kịch tính, hành động thông minh',
//        'người lớn',
//        '18',
//        'Nâng cao',
//        'https://m.media-amazon.com/images/I/513VTCDLp9L._UF1000,1000_QL80_.jpg'
//        ),
//        (
//            'Lập trình Java cho người mới bắt đầu',
//            'Hướng dẫn cơ bản cho lập trình Java từ đầu.',
//            'Herbert Schildt',
//            'Học thuật / Giáo dục',
//            'lập trình, java, cơ bản',
//            'sinh viên, học sinh',
//            '16-25',
//            'Dễ',
//            'https://salt.tikicdn.com/cache/w1200/ts/product/5c/1d/ed/ad299b78f8a5289406ab1936faf066f4.jpg'
//        );
//    """;

    try (Connection connection = DriverManager.getConnection(jdbcURL, username, password);
         Statement statement = connection.createStatement()) {

        statement.executeUpdate(insertAdmins);
        statement.executeUpdate(insertUsers);
     //   statement.executeUpdate(insertBooks);

        System.out.println("Inserted sample data into admin, user, and book tables successfully!");

    } catch (SQLException e) {
        e.printStackTrace();
        f.logException(e);
    }
}

    public void printAllData() {
        try (Connection connection = DriverManager.getConnection(jdbcURL, username, password);
             Statement statement = connection.createStatement()) {

            // 1. Admin table
            System.out.println("=== Admin Table ===");
            ResultSet rsAdmin = statement.executeQuery("SELECT * FROM admin");
            while (rsAdmin.next()) {
                System.out.println("ID: " + rsAdmin.getInt("id") +
                        ", Username: " + rsAdmin.getString("username") +
                        ", Password: " + rsAdmin.getString("password") +
                        ", Email: " + rsAdmin.getString("email"));
            }

            // 2. User table
            System.out.println("\n=== User Table ===");
            ResultSet rsUser = statement.executeQuery("SELECT * FROM user");
            while (rsUser.next()) {
                System.out.println("ID: " + rsUser.getInt("id") +
                        ", Username: " + rsUser.getString("username") +
                        ", Password: " + rsUser.getString("password") +
                        ", Email: " + rsUser.getString("email") +
                        ", Age: " + rsUser.getInt("age") +
                        ", Occupation: " + rsUser.getString("occupation") +
                        ", Major: " + rsUser.getString("major") +
                        ", Favorite Genres: " + rsUser.getString("favorite_genres") +
                        ", Created At: " + rsUser.getString("created_at"));
            }

            // 3. Book table
            System.out.println("\n=== Book Table ===");
            ResultSet rsBook = statement.executeQuery("SELECT * FROM book");
            while (rsBook.next()) {
                System.out.println("ID: " + rsBook.getInt("id") +
                        ", Title: " + rsBook.getString("title") +
                        ", Description: " + rsBook.getString("description") +
                        ", author: " + rsBook.getString("author") +

                        ", Genre: " + rsBook.getString("genre") +
                        ", Tags: " + rsBook.getString("tags") +
                        ", Target Audience: " + rsBook.getString("target_audience") +
                        ", Age Range: " + rsBook.getString("age_range") +
                        ", Difficulty: " + rsBook.getString("difficulty") +
                        ", Image URL: " + rsBook.getString("image_url"));
            }

        } catch (SQLException e) {
            e.printStackTrace();
            f.logException(e);
        }
    }


    public boolean checkLoginFromDatabase(String username_s, String password_s, boolean isAdmin) {
        String role = isAdmin ? "admin" : "user";
        String sql = "SELECT COUNT(*) FROM " + role + " WHERE username = ? AND password = ?";

        try (Connection connection = DriverManager.getConnection(jdbcURL,username, password);
             PreparedStatement stmt = connection.prepareStatement(sql)) {

            stmt.setString(1, username_s);
            stmt.setString(2, password_s);

            ResultSet rs = stmt.executeQuery();
            if (rs.next() && rs.getInt(1) > 0) {
                return true;  // ✅ Tài khoản hợp lệ
            }

        } catch (SQLException e) {
            e.printStackTrace();
            f.logException(e);  // ✅ Ghi log nếu bạn có hàm f.logException
        }

        return false;  // ❌ Không tìm thấy
    }

    public boolean insertUser(String username_s,String password_s,String email,int age, String occupation,
                           String major, String FavoriteGenres) {
        String sql = "INSERT INTO user (username, password, email, age, occupation, major, favorite_genres) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?)";

        try (Connection connection = DriverManager.getConnection(jdbcURL,username, password);
             PreparedStatement stmt = connection.prepareStatement(sql)) {

            stmt.setString(1, username_s);
            stmt.setString(2, password_s);
            stmt.setString(3, email);
            stmt.setInt(4, age);
            stmt.setString(5, occupation);
            stmt.setString(6, major);
            stmt.setString(7,FavoriteGenres);

            int rowsInserted = stmt.executeUpdate();
            if (rowsInserted > 0) {
                System.out.println("Thêm người dùng thành công!");
                return true;
            }
        } catch (SQLException e) {
            e.printStackTrace();
            f.logException(e);  // ✅ Ghi log nếu bạn có hàm f.logException
        }
        return false;

    }

    public boolean resetPassword(String username_s, String email, String newPassword) {
        String checkSql = "SELECT * FROM user WHERE username = ? AND email = ?";
        String updateSql = "UPDATE user SET password = ? WHERE username = ? AND email = ?";

        try (Connection conn = DriverManager.getConnection(jdbcURL,username, password);
                PreparedStatement checkStmt = conn.prepareStatement(checkSql);
                PreparedStatement updateStmt = conn.prepareStatement(updateSql)
        ) {
            // Bước 1: Kiểm tra tồn tại người dùng với username và email
            checkStmt.setString(1, username_s);
            checkStmt.setString(2, email);
            ResultSet rs = checkStmt.executeQuery();

            if (rs.next()) {
                // Bước 2: Nếu tồn tại, cập nhật mật khẩu mới
                updateStmt.setString(1, newPassword);
                updateStmt.setString(2, username_s);
                updateStmt.setString(3, email);

                int rowsUpdated = updateStmt.executeUpdate();
                return rowsUpdated > 0;
            } else {
                return false; // Không tìm thấy người dùng phù hợp
            }

        } catch (SQLException e) {
            e.printStackTrace();
            f.logException(e);  // ✅ Ghi log nếu bạn có hàm f.logException
            return false;
        }
    }
    public String getUserInfoAsJson(String username_s) {
        String sql = """
        SELECT JSON_OBJECT(
            'id', id,
            'username', username,
            'email', email,
            'age', age,
            'occupation', occupation,
            'major', major,
            'favorite_genres', favorite_genres,
            'created_at', created_at
        ) AS user_info
        FROM user
        WHERE username = ?
    """;

        try (Connection conn = DriverManager.getConnection(jdbcURL, username, password);
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, username_s);
            ResultSet rs = stmt.executeQuery();

            if (rs.next()) {
                return rs.getString("user_info"); // Trả về JSON chuỗi
            } else {
                return null; // Không tìm thấy người dùng
            }

        } catch (SQLException e) {
            e.printStackTrace();
            f.logException(e);  // Nếu bạn có hàm log
            return null;
        }
    }

    public boolean insertBook(
                                     String title,
                                     String description,
                                     String author,
                                     String genre,
                                     String tags,
                                     String targetAudience,
                                     String ageRange,
                                     String difficulty,
                                     String imageUrl) {
        String sql = """
            INSERT INTO book (title, description, author, genre, tags, target_audience, age_range, difficulty, image_url)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """;

        try (Connection conn = DriverManager.getConnection(jdbcURL,username, password);
             PreparedStatement stmt = conn.prepareStatement(sql)){
            stmt.setString(1, title);
            stmt.setString(2, description);
            stmt.setString(3, author);
            stmt.setString(4, genre);
            stmt.setString(5, tags);
            stmt.setString(6, targetAudience);
            stmt.setString(7, ageRange);
            stmt.setString(8, difficulty);
            stmt.setString(9, imageUrl);

            int rowsAffected = stmt.executeUpdate();
            return rowsAffected > 0;

        } catch (SQLException e) {
            e.printStackTrace();
            f.logException(e);  // ✅ Ghi log nếu bạn có hàm f.logException
            return false;
        }
    }
    public boolean updateBook(
            String id,
            String title,
            String description,
            String author,
            String genre,
            String tags,
            String targetAudience,
            String ageRange,
            String difficulty,
            String imageUrl) {

        String sql = """
        UPDATE book
        SET title = ?, description = ?,author = ?, genre = ?, tags = ?, 
            target_audience = ?, age_range = ?, difficulty = ?, image_url = ?
        WHERE id = ?
    """;

        try (Connection conn = DriverManager.getConnection(jdbcURL, username, password);
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, title);
            stmt.setString(2, description);
            stmt.setString(3, author);
            stmt.setString(4, genre);
            stmt.setString(5, tags);
            stmt.setString(6, targetAudience);
            stmt.setString(7, ageRange);
            stmt.setString(8, difficulty);
            stmt.setString(9, imageUrl);
            stmt.setString(10, id);  // dùng để xác định bản ghi cần cập nhật

            int rowsAffected = stmt.executeUpdate();
            return rowsAffected > 0;

        } catch (SQLException e) {
            e.printStackTrace();
            f.logException(e);  // Nếu bạn có phương thức ghi log
            return false;
        }
    }

    public boolean deleteBookById(int id) {
        String sql = "DELETE FROM book WHERE id = ?";
        try (Connection conn = DriverManager.getConnection(jdbcURL,username, password);
             PreparedStatement stmt = conn.prepareStatement(sql)){
            stmt.setInt(1, id);
            int rowsAffected = stmt.executeUpdate();
            return rowsAffected > 0;
        } catch (SQLException e) {
            e.printStackTrace();
            f.logException(e);
            return false;
        }
    }


    public int getTotalBooks() {
        String sql = "SELECT COUNT(*) FROM book";
        try (Connection conn = DriverManager.getConnection(jdbcURL, username, password);
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {

            if (rs.next()) {
                return rs.getInt(1);
            }

        } catch (SQLException e) {
            e.printStackTrace();
            f.logException(e);
        }
        return 0;
    }
    public int insertBook_id(String title, String description, String author, String classification, String tags,
                          String targetAudience, String ageRange, String difficulty, String imageUrl) {
        int bookId = -1;

        try (Connection conn = DriverManager.getConnection(jdbcURL, username, password);
             PreparedStatement stmt = conn.prepareStatement(
                     "INSERT INTO book (title, description, author, genre, tags, target_audience, age_range, difficulty, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                     Statement.RETURN_GENERATED_KEYS)) {

            stmt.setString(1, title);
            stmt.setString(2, description);
            stmt.setString(3, author);
            stmt.setString(4, classification);
            stmt.setString(5, tags);
            stmt.setString(6, targetAudience);
            stmt.setString(7, ageRange);
            stmt.setString(8, difficulty);
            stmt.setString(9, imageUrl);

            int affectedRows = stmt.executeUpdate();
            if (affectedRows > 0) {
                try (ResultSet generatedKeys = stmt.getGeneratedKeys()) {
                    if (generatedKeys.next()) {
                        bookId = generatedKeys.getInt(1); // Lấy ID của sách mới thêm
                    }
                }
            }
        } catch (SQLException e) {
            e.printStackTrace();
        }
        return bookId;
    }


//    public boolean checkIfTitleExists(String title) {
//        String checkTitleQuery = "SELECT COUNT(*) FROM book WHERE title = ?";
//        try (Connection connection = DriverManager.getConnection(jdbcURL, username, password);
//             PreparedStatement checkStmt = connection.prepareStatement(checkTitleQuery)) {
//
//            // Check if the title already exists
//            checkStmt.setString(1, title);
//            ResultSet resultSet = checkStmt.executeQuery();
//            resultSet.next();
//            int count = resultSet.getInt(1);
//
//            // Return true if the title exists, false otherwise
//            return count > 0;
//
//        } catch (SQLException e) {
//            f.logException(e);
//            return false; // Return false in case of any error
//        }
//    }

//    public boolean addBook(String json) {
//        try {
//            // Parse JSON
//            JSONObject jsonObject = new JSONObject(json);
//
//            String title = jsonObject.optString("title","");
//            String description = jsonObject.optString("description", "");
//            String image = jsonObject.optString("image", "");
//            if(title.equals("")||description.equals("")||image.equals("")){
//                return false;
//            }
//            String category=moduleAi.classify(title + " "+description);
//
//            if(category.equals("")){
//                return false;
//            }
//            // Check if the title already exists
//            if (checkIfTitleExists(title)) {
//                return false;
//            }
//
//            String insertBookQuery = """
//            INSERT INTO book (title, description, image, category)
//            VALUES (?, ?, ?, ?);
//        """;
//
//            try (Connection connection = DriverManager.getConnection(jdbcURL, username, password);
//                 PreparedStatement insertStmt = connection.prepareStatement(insertBookQuery)) {
//
//                insertStmt.setString(1, title);
//                insertStmt.setString(2, description);
//                insertStmt.setString(3, image);
//                insertStmt.setString(4, category);
//
//                int rowsAffected = insertStmt.executeUpdate();
//                return rowsAffected > 0;
//
//            } catch (SQLException e) {
//                f.logException(e);
//                return false;
//            }
//
//        } catch (Exception e) {
//            f.logException(e); // log JSON parsing or other errors
//            return false;
//        }
//
//
//
//}
public String getAllBooks() {
    ArrayList<book> books = new ArrayList<>();
    try (Connection connection = DriverManager.getConnection(jdbcURL, username, password);
         PreparedStatement statement = connection.prepareStatement("SELECT * FROM book");
         ResultSet resultSet = statement.executeQuery()) {
        while (resultSet.next()) {
            String id = String.valueOf(resultSet.getInt("id"));
            String title = resultSet.getString("title");
            String description = resultSet.getString("description");
            String author = resultSet.getString("author");
            String genre = resultSet.getString("genre");
            String tags = resultSet.getString("tags");
            String targetAudience = resultSet.getString("target_audience");
            String ageRange = resultSet.getString("age_range");
            String difficulty = resultSet.getString("difficulty");
            String imageUrl = resultSet.getString("image_url");
            book b = new book();
            b.setId(id);
            b.setTitle(title);
            b.setDescription(description);
            b.setAuthor(author);
            b.setGenre(genre);
            b.setTags(tags);
            b.setTargetAudience(targetAudience);
            b.setAgeRange(ageRange);
            b.setDifficulty(difficulty);
            b.setImageUrl(imageUrl);
            books.add(b);
        }

    } catch (Exception e) {
        e.printStackTrace();
        f.logException(e);
        return "404";
    }
    Gson gson = new Gson();
    return gson.toJson(books);
}

    public String getBooksByGenreCategory() {
        int tongsosach=getTotalBooks();
        String sql = "SELECT title, genre FROM book";
        JSONArray resultArray = new JSONArray();

        try (Connection conn = DriverManager.getConnection(jdbcURL, username, password);
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {

            while (rs.next()) {
                String title = rs.getString("title");
                String genreRaw = rs.getString("genre") != null ? rs.getString("genre").toLowerCase().trim() : "";

                Set<String> categories = new HashSet<>();

                // Tách các thể loại nếu có nhiều
//                String[] genres = genreRaw.split("\\s*,\\s*");
//                if (genres.length >= 2) {
//                    categories.add("Nhiều thể loại");
//                }

                // Xét từng nhóm lớn
                if (genreRaw.contains("kinh dị")) {
                    categories.add("Kinh dị");
                }
                if (genreRaw.contains("trinh thám")) {
                    categories.add("Trinh thám");
                }
                if (genreRaw.contains("tiểu thuyết")) {
                    categories.add("Tiểu thuyết");
                }
                if (genreRaw.contains("Văn học")) {
                    categories.add("Văn học");
                }
                if (genreRaw.contains("tình yêu") || genreRaw.contains("tình cảm")||genreRaw.contains("lãng mạn")) {
                    categories.add("Tình yêu");
                }
                if (genreRaw.contains("lịch sử") ||genreRaw.contains("sử văn")) {
                    categories.add("Lịch sử");
                }
                if (genreRaw.contains("khoa học")) {
                    categories.add("Khoa học");
                }
                if (genreRaw.contains("thiếu nhi")) {
                    categories.add("Thiếu nhi");
                }

                // Nếu không khớp thể loại nào thì thêm vào "Thể loại khác"
                if (categories.isEmpty()) {
                    categories.add("Thể loại khác");
                }

                // Thêm từng category riêng biệt
                for (String cat : categories) {
                    JSONObject bookJson = new JSONObject();
                    bookJson.put("title", title);
                    bookJson.put("author", title);
                    bookJson.put("genre", genreRaw);
                    bookJson.put("category", cat);
                    resultArray.put(bookJson);
                }
            }

        } catch (SQLException e) {
            e.printStackTrace();
            f.logException(e);
        }

        return resultArray.toString();
    }



//
//    public boolean deleteBook(String title) {
//        String query = "DELETE FROM book WHERE title = ?";
//        try (
//                Connection connection = DriverManager.getConnection(jdbcURL, username, password);
//                PreparedStatement statement = connection.prepareStatement(query)
//        ) {
//            statement.setString(1, title);
//            int rowsAffected = statement.executeUpdate();
//            return (rowsAffected > 0) ? true : false;
//        } catch (Exception e) {
//            f.logException(e);
//            return false;
//        }
//    }
//    public boolean updateByTitle(String jsonInput) {
//        try {
//            JsonObject jsonObject = JsonParser.parseString(jsonInput).getAsJsonObject();
//
//            String title = jsonObject.has("title") ? jsonObject.get("title").getAsString() : null;
//            String description = jsonObject.has("description") ? jsonObject.get("description").getAsString() : null;
//            String image = jsonObject.has("image") ? jsonObject.get("image").getAsString() : null;
//            String category = jsonObject.has("category") ? jsonObject.get("category").getAsString() : null;
//
//            if (title == null || title.isEmpty()) {
//                return false;
//            }
//
//            StringBuilder sql = new StringBuilder("UPDATE book SET ");
//            boolean hasUpdate = false;
//
//            if (description != null) {
//                sql.append("description = ?, ");
//                hasUpdate = true;
//            }
//            if (image != null) {
//                sql.append("image = ?, ");
//                hasUpdate = true;
//            }
//            if (category != null) {
//                sql.append("category = ?, ");
//                hasUpdate = true;
//            }
//
//            if (!hasUpdate) {
//                return false;
//            }
//
//            sql.setLength(sql.length() - 2);
//            sql.append(" WHERE title = ?");
//
//            try (Connection conn = DriverManager.getConnection(jdbcURL, username, password);
//                 PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
//
//                int index = 1;
//                if (description != null) {
//                    stmt.setString(index++, description);
//                }
//                if (image != null) {
//                    stmt.setString(index++, image);
//                }
//                if (category != null) {
//                    stmt.setString(index++, category);
//                }
//                stmt.setString(index, title);
//
//                int rowsUpdated = stmt.executeUpdate();
//                return rowsUpdated > 0;
//            }
//        } catch (Exception e) {
//            f.logException(e);
//        }
//        return false;
//    }
//    public String filterBooksByCategory(String category) {
//        List<Book> books = new ArrayList<>();
//
//        if (category == null || category.trim().isEmpty()) {
//            return "[]"; // Trả về mảng rỗng nếu category không hợp lệ
//        }
//
//        String sql = "SELECT * FROM book WHERE category = ?";
//
//        try (Connection conn = DriverManager.getConnection(jdbcURL, username, password);
//             PreparedStatement stmt = conn.prepareStatement(sql)) {
//
//            stmt.setString(1, category);
//            ResultSet rs = stmt.executeQuery();
//
//            while (rs.next()) {
//                Book book = new Book(
//                        rs.getInt("id"),
//                        rs.getString("title"),
//                        rs.getString("description"),
//                        rs.getString("image"),
//                        rs.getString("category"),
//                        rs.getString("createdAt")
//                );
//                books.add(book);
//            }
//
//        } catch (Exception e) {
//            f.logException(e);
//        }
//
//        Gson gson = new GsonBuilder().setPrettyPrinting().create();
//        return gson.toJson(books);
//    }

    private List<String> classifyGenre(String genreRaw) {
        List<String> categories = new ArrayList<>();

        // Kiểm tra các thể loại theo thứ tự ưu tiên
        if (genreRaw.contains("kinh dị")) {
            categories.add("Kinh dị");
        } else if (genreRaw.contains("trinh thám")) {
            categories.add("Trinh thám");
        } else if (genreRaw.contains("tiểu thuyết")) {
            categories.add("Tiểu thuyết");
        } else if (genreRaw.contains("văn học")) {
            categories.add("Văn học");
        } else if (genreRaw.contains("tình yêu") || genreRaw.contains("tình cảm") || genreRaw.contains("lãng mạn")) {
            categories.add("Tình yêu");
        } else if (genreRaw.contains("lịch sử") || genreRaw.contains("sử văn")) {
            categories.add("Lịch sử");
        } else if (genreRaw.contains("khoa học")) {
            categories.add("Khoa học");
        } else if (genreRaw.contains("thiếu nhi")) {
            categories.add("Thiếu nhi");
        }

        // Nếu không có thể loại nào khớp, thêm vào "Thể loại khác"
        if (categories.isEmpty()) {
            categories.add("Thể loại khác");
        }

        // Trả về danh sách thể loại
        return categories;
    }


    // Hàm thống kê tỉ lệ sách theo thể loại
    public String getBookGenreStats() {
        Map<String, Integer> genreCount = new HashMap<>();
        int totalBooks = getTotalBooks();  // Lấy tổng số sách

        try (Connection connection = DriverManager.getConnection(jdbcURL, username, password);
             PreparedStatement statement = connection.prepareStatement("SELECT * FROM book");
             ResultSet resultSet = statement.executeQuery()) {

            // Duyệt qua tất cả các sách
            while (resultSet.next()) {
                String genreRaw = resultSet.getString("genre").toLowerCase();

                // Phân loại thể loại sách
                List<String> categories = classifyGenre(genreRaw);

                // Đếm số lượng sách theo thể loại chính
                for (String category : categories) {
                    genreCount.put(category, genreCount.getOrDefault(category, 0) + 1);
                }
            }

        } catch (Exception e) {
            e.printStackTrace();
            return "404";
        }

        // Tính toán tỉ lệ phần trăm và tạo kết quả trả về
        Map<String, Object> stats = new HashMap<>();
        for (Map.Entry<String, Integer> entry : genreCount.entrySet()) {
            String genre = entry.getKey();
            int count = entry.getValue();
            double percentage = ((double) count / totalBooks) * 100;

            Map<String, Object> genreStats = new HashMap<>();
            genreStats.put("count", count);
            genreStats.put("percentage", String.format("%.2f", percentage) + "%");

            stats.put(genre, genreStats);
        }

        // Trả về kết quả dưới dạng JSON
        Gson gson = new Gson();
        return gson.toJson(stats);
    }
    public int getTotalUsers() {
        int totalUsers = 0;

        String sql = "SELECT COUNT(*) FROM user";

        try (Connection connection = DriverManager.getConnection(jdbcURL, username, password);
             PreparedStatement statement = connection.prepareStatement(sql);
             ResultSet resultSet = statement.executeQuery()) {

            // Lấy kết quả đếm từ cơ sở dữ liệu
            if (resultSet.next()) {
                totalUsers = resultSet.getInt(1); // Đếm tổng số người dùng
            }

        } catch (Exception e) {
            e.printStackTrace();
            // Xử lý lỗi (có thể trả về giá trị 0 hoặc ném ngoại lệ)
        }

        return totalUsers;
    }

    public String getUserAgeStats() {
        Map<String, Map<String, Object>> ageGroupStats = new HashMap<>();
        int totalUsers = getTotalUsers(); // Hàm lấy tổng số người dùng

        String sql = "SELECT " +
                "CASE " +
                "WHEN age BETWEEN 7 AND 12 THEN '7-12' " +
                "WHEN age BETWEEN 13 AND 16 THEN '13-16' " +
                "WHEN age BETWEEN 17 AND 25 THEN '17-25' " +
                "WHEN age BETWEEN 26 AND 30 THEN '26-30' " +
                "WHEN age BETWEEN 31 AND 40 THEN '31-40' " +
                "WHEN age > 40 THEN '>40' " +
                "ELSE 'Unknown' " +
                "END AS age_group, " +
                "COUNT(*) AS user_count " +
                "FROM user " +
                "GROUP BY age_group " +
                "ORDER BY FIELD(age_group, '7-12', '13-16', '17-25', '26-30', '31-40', '>40')";

        try (Connection connection = DriverManager.getConnection(jdbcURL, username, password);
             PreparedStatement statement = connection.prepareStatement(sql);
             ResultSet resultSet = statement.executeQuery()) {

            // Duyệt qua các nhóm tuổi và tính toán tỉ lệ
            while (resultSet.next()) {
                String ageGroup = resultSet.getString("age_group");
                int userCount = resultSet.getInt("user_count");
                double percentage = ((double) userCount / totalUsers) * 100;

                Map<String, Object> stats = new HashMap<>();
                stats.put("count", userCount);
                stats.put("percentage", String.format("%.2f", percentage) + "%");

                ageGroupStats.put(ageGroup, stats);
            }

        } catch (Exception e) {
            e.printStackTrace();
            return "404";
        }

        // Trả về kết quả dưới dạng JSON
        Gson gson = new Gson();
        return gson.toJson(ageGroupStats);
    }

}