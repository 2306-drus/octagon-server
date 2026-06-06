const express = require('express');
const app = express();

app.get('/', (req, res) => {
    res.send('<h1>Привет, Октагон!</h1>');
});

app.get('/static', (req, res) => {
    res.json({
        header: "Hello",
        body: "Octagon NodeJS Test"
    });
});

app.get('/dynamic', (req, res) => {
    const a = req.query.a;
    const b = req.query.b;
    const c = req.query.c;

    const numA = Number(a);
    const numB = Number(b);
    const numC = Number(c);
    
    if (a === undefined || b === undefined || c === undefined) {
        return res.json({ header: "Error" });
    }

    if (isNaN(numA) || isNaN(numB) || isNaN(numC)) {
        return res.json({ header: "Error" });
    }

    const result = (numA * numB * numC) / 3;

    res.json({
        header: "Calculated",
        body: String(result)
    });
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Сервер запущен! http://localhost:${PORT}`);
});