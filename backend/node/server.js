import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { fileURLToPath } from "url"; 
import path from "path";
import fs from "fs"; 
import multer from "multer";
import { spawn } from "child_process";



dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));


// storage for uploads
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const storage = multer.diskStorage({
destination: (req, file, cb) => cb(null, uploadDir),
filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname)
});
const upload = multer({ storage });


app.post("/api/analyze", upload.single("resume"), (req, res) => {
try {
const jdText = req.body.jd || "";
if (!req.file) return res.status(400).json({ error: "No resume uploaded" });


const pythonPath = process.env.PYTHON_PATH || "python";
const analyzerPath = path.resolve(__dirname, process.env.PY_ANALYZER || "../python/analyze.py");


const payload = { resume_path: req.file.path, jd_text: jdText };


const py = spawn(pythonPath, [analyzerPath]);
let stdout = "";
let stderr = "";


py.stdout.on("data", (d) => (stdout += d.toString()));
py.stderr.on("data", (d) => (stderr += d.toString()));


py.on("close", (code) => {
// delete file after processing (optional)
fs.unlink(req.file.path, () => {});


if (code !== 0) {
console.error("Python exited with", code, stderr);
return res.status(500).json({ error: "Analyzer failed", details: stderr });
}
try {
const json = JSON.parse(stdout);
return res.json(json);
} catch (e) {
console.error("Invalid JSON from analyzer", e, stdout);
return res.status(500).json({ error: "Invalid analyzer output" });
}
});


py.stdin.write(JSON.stringify(payload));
py.stdin.end();
} catch (err) {
console.error(err);
res.status(500).json({ error: "Server error" });
}
});


app.get("/health", (req, res) => res.json({ ok: true }));


const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`API listening on http://localhost:${port}`));