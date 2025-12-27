import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;
const basePath = process.env.ASSETS_PATH || "";
const N = 100;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.json({ message: "Welcome to the API" });
});

const getObject = () => ({
    id: Math.floor(Math.random() * N) + 1,
    url: "",
    lastUsed: Math.floor(Math.random() * N) + 1,
});

app.get("/items", (req, res) => {
    const a = Array.from({ length: 10 }, () => getObject());
    const b = Array.from({ length: 5 }, () => getObject());
    const c = Array.from({ length: 7 }, () => getObject());

    const items = [a, b, c];
    res.json(items);
});

app.get("/photo", (req, res) => {
    const filePath = path.join(basePath, "boots.jpg");
    const stream = fs.createReadStream(filePath);
    stream.on("error", (err) => {
        console.error(err);
        res.status(500).send("Error reading file");
    });

    // set content-type as needed
    res.setHeader("Content-Type", "application/octet-stream");
    stream.pipe(res);
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
