import "dotenv/config";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import routes from "./routes/index.js";

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true,
}));
app.use(morgan("dev"));
app.use("/api", routes);
app.post("/test", (req, res) => {
  console.log("Test body:", req.body);
  res.json({ body: req.body });
});

app.get("/", (req, res) => res.send("CleanFeed API is running 🚀"));

export default app;