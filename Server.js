const express = require("express");
const app = express();
const dotenv = require("dotenv");
const cors = require("cors");
const http = require("http");
const cookieParser = require("cookie-parser");


//dbconnection and admin create ------->
const dbConnection = require("./config/dbConnection");
// const createSuperAdmin = require("./Auth/Superadmin");

//config..............>
dotenv.config({ path: "config/.env" });
app.use(cors({
  origin: "*",
  credentials: true,
}));

app.use("/uploads", express.static("uploads"));
app.use(cookieParser());
app.use(express.json());
app.use(function (err, req, res, next) {
  // Handle specific errors like 502, 504, etc.
  if (err.status === 502 || err.status === 504) {
    res.status(502).json({ error: "Bad Gateway" });
  } else {
    next(err);
  }
});

// Create the server---------->
const server = http.createServer(app);

//Route Import----------------->
const videoRoutes  = require('./routes/videoRoutes');
const productRoutes  = require('./routes/productRoutes');




app.get("/test", (req, res) => {
  res.send("Welcome to the Finance software API Server!");
});


app.use("/api", videoRoutes);
app.use("/api", productRoutes);



server.listen(process.env.PORT, () => {
  dbConnection();
  console.log(`📡 Hey Jeet your is Server running successfully`);
});
