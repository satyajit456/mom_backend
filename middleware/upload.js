const multer = require("multer");
const path = require("path");
const fs = require("fs");

// // Storage configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Separate folders for images and videos
    let uploadPath = "uploads/others/";
    if (file.mimetype.startsWith("video/")) uploadPath = "uploads/videos/";
    else if (file.mimetype.startsWith("image/")) uploadPath = "uploads/images/";

    if (!fs.existsSync(uploadPath)) fs.mkdirSync(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    cb(null, file.fieldname + "-" + Date.now() + path.extname(file.originalname));
  },
});

// Filter to accept images and videos
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("video/") || file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Only image and video files are allowed!"), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB max
});

module.exports = upload;




// const uploadDir = "./uploads";
// if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

// const storage = multer.diskStorage({
//   destination: (req, file, cb) => {
//     cb(null, uploadDir);
//   },
//   filename: (req, file, cb) => {
//     cb(null, Date.now() + path.extname(file.originalname));
//   },
// });

// const upload = multer({
//   storage,
//   limits: { fileSize: 200 * 1024 * 1024 }, // 200 MB limit
//   fileFilter: (req, file, cb) => {
//     const allowedTypes = /mp4|mov|avi|mkv/;
//     const ext = path.extname(file.originalname).toLowerCase();
//     if (allowedTypes.test(ext)) cb(null, true);
//     else cb(new Error("Only video files are allowed"));
//   },
// });

// module.exports = upload;

