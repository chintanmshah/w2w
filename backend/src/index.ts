import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;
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

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
