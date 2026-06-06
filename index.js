const express = require('express');
const db = require('./db'); 
const app = express();


app.use(express.json());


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
    res.json({ header: "Calculated", body: String(result) });
});




app.get('/getAllItems', (req, res) => {
    const sql = 'SELECT * FROM Items';
    
    db.query(sql, (err, results) => {
        if (err) {
            console.error('Ошибка запроса:', err);
            return res.status(500).json({ error: 'Ошибка сервера' });
        }
        res.json(results); 
    });
});

app.get('/addItem', (req, res) => {
    const name = req.query.name;
    const desc = req.query.desc;
    
    if (!name || !desc) {
        return res.json(null); 
    }
    
    const sql = 'INSERT INTO Items (name, `desc`) VALUES (?, ?)';
    db.query(sql, [name, desc], (err, result) => {
        if (err) {
            console.error('Ошибка добавления:', err);
            return res.status(500).json({ error: 'Ошибка сервера' });
        }
        
        res.json({
            id: result.insertId,
            name: name,
            desc: desc
        });
    });
});

app.get('/deleteItem', (req, res) => {
    const id = req.query.id;
    
    if (!id || isNaN(Number(id))) {
        return res.json(null); 
    }

    const checkSql = 'SELECT * FROM Items WHERE id = ?';
    db.query(checkSql, [id], (err, results) => {
        if (err) {
            console.error('Ошибка проверки:', err);
            return res.status(500).json({ error: 'Ошибка сервера' });
        }
        
        if (results.length === 0) {
            return res.json({});
        }
        
        const deleteSql = 'DELETE FROM Items WHERE id = ?';
        db.query(deleteSql, [id], (err) => {
            if (err) {
                console.error('Ошибка удаления:', err);
                return res.status(500).json({ error: 'Ошибка сервера' });
            }
            res.json({ message: 'Запись удалена', id: id });
        });
    });
});

app.get('/updateItem', (req, res) => {
    const id = req.query.id;
    const name = req.query.name;
    const desc = req.query.desc;
    
    if (!id || isNaN(Number(id)) || !name || !desc) {
        return res.json(null); 
    }
    
    const checkSql = 'SELECT * FROM Items WHERE id = ?';
    db.query(checkSql, [id], (err, results) => {
        if (err) {
            console.error('Ошибка проверки:', err);
            return res.status(500).json({ error: 'Ошибка сервера' });
        }
        
        if (results.length === 0) {
            return res.json({}); 
        }
        
        const updateSql = 'UPDATE Items SET name = ?, `desc` = ? WHERE id = ?';
        db.query(updateSql, [name, desc, id], (err) => {
            if (err) {
                console.error('Ошибка обновления:', err);
                return res.status(500).json({ error: 'Ошибка сервера' });
            }
            
            res.json({
                id: Number(id),
                name: name,
                desc: desc
            });
        });
    });
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Сервер запущен! http://localhost:${PORT}`);
    console.log(`Проверьте подключение к БД в консоли выше ^`);
});