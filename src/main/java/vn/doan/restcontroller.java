package vn.doan;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.opencsv.CSVReader;
import com.opencsv.exceptions.CsvValidationException;
import org.springframework.core.io.ClassPathResource;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/res")
@CrossOrigin(origins = "*", allowedHeaders = "*")
public class restcontroller {
    @GetMapping("/cre")
    public void create(){
        sql_function sql=new sql_function();
        sql.CreateAndResetDatabase();
        sql.CreateUser();
        sql.CreateAdmin();
        sql.insertSampleData();
    }
    @GetMapping("/in")
    public void in(){
        sql_function sql=new sql_function();
         sql.printAllData();
    }
    @GetMapping("/a")
    public String fin(){
        return "thanh cong";
    }


    @PostMapping("/suggest_genre")
    public String suggestGenre(@RequestBody Map<String, String> payload) {
        String description = payload.get("description");
//        System.out.println(description);
//        String genre =description;
        String genre = openAi.classifyBook(description);
        return genre.replaceAll("\\.$", "");
    }
    @PostMapping("/suggest_tags")
    public String suggest_tags(@RequestBody Map<String, String> payload) {
        String description = payload.get("description");
        String tags = openAi.suggestTags(description);
        return tags;
    }

    @GetMapping("/filemau")
    public String loadBooksFromFile() {
        int count = 0;
        sql_function sql = new sql_function(); // hoặc Autowired nếu dùng DI

        try {
            ClassPathResource resource = new ClassPathResource("extrabook.txt");
            BufferedReader reader = new BufferedReader(
                    new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8));

            String line;

            while ((line = reader.readLine()) != null) {
                String[] parts = line.split(" - ");
                if (parts.length < 9) {
                  //  System.out.println("dòng lỗi: " + line);
                    continue; // bỏ dòng lỗi
                }
                // Truyền từng trường một vào hàm
                sql.insertBook(
                        parts[0].trim(), // title
                        parts[1].trim(), // description
                        parts[2].trim(), // author
                        parts[3].trim(), // genre
                        parts[4].trim(), // tags
                        parts[5].trim(), // targetAudience
                        parts[6].trim(), // ageRange
                        parts[7].trim(), // difficulty
                        parts[8].trim()  // imageUrl
                );
                count++;
                //System.out.println("dòng insert thành công: "+line);
            }
            return "Đã thêm " + count + " sách từ file extrabook.txt";
        } catch (Exception e) {
            e.printStackTrace();
            return "Lỗi khi đọc file: " + e.getMessage();
        }
    }


    @PostMapping("/addbook")
    public String addBook(@RequestBody Map<String, String> payload) {
        function fun=new function();
        sql_function sql=new sql_function();
        String title = payload.get("title");
        String description = payload.get("description");
        String author = payload.get("author");
        String genre = fun.normalizeIfHasUppercase(payload.get("genre"));
        String tags = fun.normalizeIfHasUppercase(payload.get("tags"));
        String targetAudience = payload.get("targetAudience");
        String ageRangeStr = payload.get("ageRange"); // cần ép kiểu
        String difficulty = payload.get("difficulty");
        String imageUrl = payload.get("imageUrl");
        if(sql.insertBook(title,description,author,genre,tags,targetAudience,ageRangeStr,difficulty,imageUrl)){
            return "true";
        }else{
            return "false";
        }
    }
    @GetMapping("/getbook")
    public String getBook() {
        sql_function sql = new sql_function();
     //   System.out.println(sql.getAllBooks());
    return sql.getAllBooks();
    }

    @PostMapping("/upload")
    public String uploadCsvFile(@RequestParam("file") MultipartFile file) {
        if (file.isEmpty()) return "false01";

        String fileName = file.getOriginalFilename();
        if (fileName == null || !fileName.toLowerCase().endsWith(".csv")) return "false02";

        sql_function sql = new sql_function();
        List<book> books = new ArrayList<>();

        try (CSVReader csvReader = new CSVReader(new InputStreamReader(file.getInputStream()))) {
            String[] fields;
            boolean isFirstLine = true;

            while ((fields = csvReader.readNext()) != null) {
                if (isFirstLine) {
                    isFirstLine = false;
                    continue; // bỏ dòng tiêu đề
                }

                if (fields.length < 2 || fields[0].trim().isEmpty() || fields[1].trim().isEmpty()) {
                    continue;
                }

                String title = fields[0].trim();
                String description = fields[1].trim();
                String author = fields.length > 2 ? fields[2].trim() : "";
                String targetAudience = fields.length > 3 ? fields[3].trim() : "";
                String ageRange = fields.length > 4 ? fields[4].trim() : "";
                String difficulty = fields.length > 5 ? fields[5].trim() : "";
                String imageUrl = fields.length > 6 ? fields[6].trim() : "";

                // Tạo đối tượng Book
                book newBook = new book();

                // Chèn vào cơ sở dữ liệu và lấy ID của sách
                int bookId = sql.insertBook_id(
                        title,
                        description,
                        author,
                        openAi.classifyBook(description),
                        openAi.suggestTags(description),
                        targetAudience,
                        ageRange,
                        difficulty,
                        imageUrl
                );

                if (bookId > 0) {
                    // Gán ID cho sách mới
                    newBook.setId(String.valueOf(bookId)); // Chuyển ID thành String
                    newBook.setTitle(title);
                    newBook.setDescription(description);
                    newBook.setAuthor(author);
                    newBook.setGenre(openAi.classifyBook(description));
                    newBook.setTags(openAi.suggestTags(description));
                    newBook.setTargetAudience(targetAudience);
                    newBook.setAgeRange(ageRange);
                    newBook.setDifficulty(difficulty);
                    newBook.setImageUrl(imageUrl);
                    books.add(newBook); // Thêm sách vào danh sách
                }
            }

        } catch (IOException | CsvValidationException e) {
            e.printStackTrace();
            return "false";
        }

        try {
            // Chuyển danh sách sách thành chuỗi JSON
            ObjectMapper objectMapper = new ObjectMapper();
            return objectMapper.writeValueAsString(books); // Trả về JSON chứa danh sách sách
        } catch (IOException e) {
            e.printStackTrace();
            return "false";
        }
    }

    @PostMapping("/getuser")
    public String getuser(@RequestBody Map<String, String> payload) {
        String username = payload.get("username");
        sql_function sql = new sql_function();
        return sql.getUserInfoAsJson(username);
    }

    @PostMapping("/getuserbook")
    public String getuserbook(@RequestBody Map<String, String> payload) {
        String username = payload.get("username");
        sql_function sql = new sql_function();
       // String username_info=sql.getUserInfoAsJson(username);
        return sql.suggestBooksForUser(username);
    }


    @GetMapping("/checkb")
    public String checkb(@RequestParam(value = "username", defaultValue = "default")  String username) {
        sql_function sql = new sql_function();
      //  System.out.println("thông tin sách:"+sql.suggestBooksForUser(username));
        return sql.suggestBooksForUser(username);
    }

    @PostMapping("/deletebook")
    public String deleteBook(@RequestBody Map<String, Object> payload) {
        Object idObj = payload.get("id");
        int id;

        if (idObj instanceof Integer) {
            id = (Integer) idObj;
        } else if (idObj instanceof String) {
            try {
                id = Integer.parseInt((String) idObj);
            } catch (NumberFormatException e) {
                return "false"; // hoặc xử lý lỗi tùy ý
            }
        } else {
            return "false"; // kiểu dữ liệu không hợp lệ
        }        sql_function sql = new sql_function();
        boolean success = sql.deleteBookById(id);
        return success ? "true" : "false";
    }

    @PostMapping("/updatebook")
    public String updatebook(@RequestBody Map<String, String> payload){
        function fun=new function();
        sql_function sql=new sql_function();
        String id=payload.get("id");
        String title = payload.get("title");
        String description = payload.get("description");
        String author= payload.get("author");
        String genre = fun.normalizeIfHasUppercase(payload.get("genre"));
        String tags = fun.normalizeIfHasUppercase(payload.get("tags"));
        String targetAudience = fun.normalizeIfHasUppercase(payload.get("targetAudience"));
        String ageRangeStr = payload.get("ageRange"); // cần ép kiểu
        String difficulty = payload.get("difficulty");
        String imageUrl = payload.get("imageUrl");
        if(sql.updateBook(id,title,description,author,genre,tags,targetAudience,ageRangeStr,difficulty,imageUrl)){
            return "true";
        }else{
            return "false";
        }

    }
//    @GetMapping("getlinkbook")
//    public int getlink(@RequestBody Map<String, String> payload) {
//
//        return sql.getTotalBooks();
//    }

    @GetMapping("/getquantitybook")
    public int getquantitybook() {
        sql_function sql = new sql_function();
        //  System.out.println("thông tin sách:"+sql.suggestBooksForUser(username));
        return sql.getTotalBooks();
    }
    @PostMapping("/getgenreBooklist")
    public String getgenreBooklist() {
        sql_function sql = new sql_function();
        //  System.out.println("thông tin sách:"+sql.suggestBooksForUser(username));
        return sql.getBooksByGenreCategory();
    }
    @PostMapping("/getStatisticsCategory")
    public String getStatisticsCategory() {
        sql_function sql = new sql_function();
        //  System.out.println("thông tin sách:"+sql.suggestBooksForUser(username));
        return sql.getBookGenreStats();
    }
    @PostMapping("/getStatisticsUserAge")
    public String getStatisticsUserAge() {
        sql_function sql = new sql_function();
        //  System.out.println("thông tin sách:"+sql.suggestBooksForUser(username));
        return sql.getUserAgeStats();
    }
}
