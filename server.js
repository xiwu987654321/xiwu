const express = require("express");
const session = require("express-session");
const app = express();

// ✅ 解析表單與 JSON
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// ✅ Session
app.use(session({
  secret: "secret",
  resave: false,
  saveUninitialized: true
}));

// 模擬商品 & 訂單資料
let products = [
  { id: 1, name: "商品A", price: 100, stock: 10, image: "https://via.placeholder.com/100" },
  { id: 2, name: "商品B", price: 200, stock: 5, image: "https://via.placeholder.com/100" }
];
let orders = [];

// ================= 前台首頁 =================
app.get("/", (req, res) => {
  res.send(`
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="UTF-8">
    <title>購物網站</title>
    <style>
      body { font-family: Arial, sans-serif; margin:0; padding:0; background:#f5f5f5; }
      h1 { text-align:center; padding:20px; margin:0; background:rgb(166,229,214); color:#333; }
      .products { display:flex; flex-wrap:wrap; justify-content:center; padding:20px; }
      .product { background:white; border-radius:8px; box-shadow:0 2px 6px rgba(0,0,0,0.15); margin:10px; padding:15px; width:200px; text-align:center; transition:transform 0.2s; }
      .product:hover { transform:scale(1.05); }
      .product img { max-width:100%; border-radius:6px; cursor:pointer; }
      .product button { background:rgb(174,187,221); color:white; border:none; padding:8px 12px; margin-top:10px; border-radius:4px; cursor:pointer; }
      .product button:hover { background:rgb(140,160,200); }

      /* 購物車側邊 */
      .cart-sidebar { position:fixed; top:0; right:-400px; width:350px; height:100%; background:white; box-shadow:-2px 0 8px rgba(0,0,0,0.2); transition: right 0.3s ease; padding:20px; overflow-y:auto; z-index:1000; }
      .cart-sidebar.open { right:0; }
      .cart-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; }
      .cart-header h2 { margin:0; font-size:18px; }

      /* 購物車開關按鈕 */
      .cart-toggle { position:fixed; top:50%; right:0; transform:translateY(-50%); background:rgb(174,187,221); color:white; padding:10px 16px; border-radius:8px 0 0 8px; cursor:pointer; z-index:1100; font-size:16px; }
      .cart-toggle .badge { background:red; color:white; border-radius:50%; padding:2px 6px; font-size:12px; position:absolute; top:5px; right:5px; }

      table { border-collapse:collapse; width:100%; margin-top:10px; font-size:14px; }
      th, td { border:1px solid #ddd; padding:6px; text-align:center; }
      .qty-controls { display:flex; justify-content:center; align-items:center; }
      .qty-controls button { width:25px; height:25px; border:none; background:rgb(166,229,214); color:white; cursor:pointer; border-radius:4px; margin:0 4px; }
      .qty-controls input { width:40px; text-align:center; border:1px solid #ccc; border-radius:4px; }

      .remove-btn { background:#f44336; color:white; border:none; padding:4px 8px; border-radius:4px; cursor:pointer; }
      .remove-btn:hover { background:#c62828; }

      .total { text-align:right; font-weight:bold; margin-top:10px; }

      .checkout-btn { background:#4caf50; color:white; border:none; padding:10px; width:100%; margin-top:10px; border-radius:6px; cursor:pointer; font-size:15px; }
      .checkout-btn:hover { background:#388e3c; }

      /* 訂單彈窗 */
      .modal { display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.4); justify-content:center; align-items:center; z-index:2000; }
      .modal-content { background:white; padding:20px; border-radius:8px; width:300px; position:relative; }
      .close-btn { position:absolute; top:8px; right:8px; background:none; border:none; font-size:14px; cursor:pointer; color:#999; padding: 0; margin: 0; line-height: 1; width: auto;  height: auto; border-radius: 50%; transition: background 0.2s, color 0.2s;}
      .close-btn:hover { color:#333; }
      .modal-content h3 { margin-top:0; }
      .modal-content input { width:100%; margin:6px 0; padding:6px; border:1px solid #ccc; border-radius:4px; }

      /* ✅ 美化送出按鈕 */
      .modal-content button.submit-btn { 
        width:100%; 
        padding:10px; 
        background:rgb(174,187,221); 
        color:white; 
        border:none; 
        border-radius:20px; 
        margin-top:10px; 
        cursor:pointer; 
        font-size:14px;
        transition: background 0.2s;
      }
      .modal-content button.submit-btn:hover { background:rgb(140,160,200); }

      /* ✅ 圖片放大 Modal */
      .img-modal { display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); justify-content:center; align-items:center; z-index:3000; }
      .img-modal img { max-width:90%; max-height:90%; border-radius:10px; box-shadow:0 4px 15px rgba(0,0,0,0.5); }
    </style>
  </head>
  <body>
    <h1>購物網站</h1>
    <div class="products" id="products"></div>

    <!-- 購物車開關按鈕 (🛒 + 數量) -->
    <div class="cart-toggle" onclick="toggleCart()">
      🛒
      <span class="badge" id="cartCount">0</span>
    </div>

    <!-- 側邊購物車 -->
    <div class="cart-sidebar" id="cartSidebar">
      <div class="cart-header">
        <h2>購物車</h2>
        <button class="close-btn" onclick="toggleCart()">✖</button>
      </div>
      <table id="cartTable">
        <thead><tr><th>商品</th><th>數量</th><th>單價</th><th>小計</th><th>操作</th></tr></thead>
        <tbody></tbody>
      </table>
      <div id="total" class="total">總價: 0 元</div>
      <button class="checkout-btn" onclick="openOrderModal()">送出訂單</button>
    </div>

    <!-- 訂單視窗 -->
    <div class="modal" id="orderModal">
      <div class="modal-content">
        <button class="close-btn" onclick="closeOrderModal()">✖</button>
        <h3>填寫訂單資料</h3>
        <input type="text" id="name" placeholder="姓名">
        <input type="text" id="address" placeholder="地址">
        <input type="text" id="phone" placeholder="電話 (10碼)">
        <button class="submit-btn" onclick="checkout()">確認送出</button>
      </div>
    </div>

    <!-- ✅ 圖片放大 Modal -->
    <div class="img-modal" id="imgModal" onclick="closeImgModal()">
      <img id="imgModalContent" src="">
    </div>

    <script>
      let cart = [];

      async function loadProducts(){
        let res = await fetch('/api/products');
        let list = await res.json();
        document.getElementById('products').innerHTML = list.map(p => 
          \`<div class="product">
            <img src="\${p.image}" onclick="openImgModal('\${p.image}')"><br>
            <b>\${p.name}</b><br>
            價格: \${p.price} 元<br>
            剩餘: \${p.stock} 件<br>
            <button onclick="addToCart(\${p.id})" \${p.stock <= 0 ? "disabled" : ""}>加入購物車</button>
          </div>\`
        ).join('');
      }

      function toggleCart(){
        document.getElementById('cartSidebar').classList.toggle('open');
      }

      function addToCart(id){
        fetch('/api/products').then(r=>r.json()).then(list=>{
          let item = list.find(x=>x.id===id);
          if(!item || item.stock <= 0){
            alert("商品已售完，無法加入購物車");
            return;
          }
          let p = cart.find(i => i.id===id);
          if(p){ 
            if(p.qty < item.stock){
              p.qty++; 
            } else {
              alert("已達商品庫存上限");
            }
          } else { 
            cart.push({id:item.id, name:item.name, price:item.price, qty:1, stock:item.stock}); 
          }
          renderCart();
        });
      }

      function renderCart(){
        let tbody=document.querySelector('#cartTable tbody');
        tbody.innerHTML = cart.map(i =>
          \`<tr>
            <td>\${i.name}</td>
            <td>
              <div class="qty-controls">
                <button onclick="changeQty(\${i.id}, -1)">-</button>
                <input type="text" value="\${i.qty}" readonly>
                <button onclick="changeQty(\${i.id}, 1)">+</button>
              </div>
            </td>
            <td>\${i.price}</td>
            <td>\${i.price * i.qty}</td>
            <td><button class="remove-btn" onclick="removeItem(\${i.id})">刪除</button></td>
          </tr>\`
        ).join('');
        let total = cart.reduce((sum,i)=>sum+i.price*i.qty,0);
        document.getElementById('total').innerText = "總價: " + total + " 元";
        
        // ✅ 更新購物車數量 badge
        document.getElementById('cartCount').innerText = cart.reduce((sum,i)=>sum+i.qty,0);
      }

      function changeQty(id, delta){
        fetch('/api/products').then(r=>r.json()).then(list=>{
          let item = list.find(x=>x.id===id);
          let p = cart.find(i=>i.id===id);
          if(p && item){
            if(delta > 0 && p.qty >= item.stock){
              alert("已達商品庫存上限");
              return;
            }
            p.qty += delta;
            if(p.qty <= 0) cart = cart.filter(i=>i.id!==id);
          }
          renderCart();
        });
      }

      function removeItem(id){
        cart = cart.filter(i=>i.id!==id);
        renderCart();
      }

      function openOrderModal(){
        if(cart.length===0) return alert("購物車是空的");
        document.getElementById('orderModal').style.display='flex';
      }
      function closeOrderModal(){ document.getElementById('orderModal').style.display='none'; }

      function checkout(){
        let name=document.getElementById('name').value.trim();
        let address=document.getElementById('address').value.trim();
        let phone=document.getElementById('phone').value.trim();

        // ✅ 電話只允許數字，並自動清除 "-" 空白等符號
        phone = phone.replace(/\\D/g, "");

        if(!name||!address||!phone) return alert("請完整輸入資料");
        if(phone.length !== 10) return alert("電話必須是10位數字");

        fetch('/api/orders',{
          method:"POST",
          headers:{"Content-Type":"application/json"},
          body:JSON.stringify({name,address,phone,items:cart})
        }).then(r=>r.text()).then(msg=>{
          alert(msg);
          cart=[]; renderCart(); closeOrderModal(); toggleCart();
        });
      }

      // ✅ 圖片放大功能
      function openImgModal(src){
        document.getElementById('imgModal').style.display='flex';
        document.getElementById('imgModalContent').src = src;
      }
      function closeImgModal(){
        document.getElementById('imgModal').style.display='none';
      }

      loadProducts();
    </script>
  </body>
  </html>
  `);
});


// ================= API =================
app.get("/api/products",(req,res)=>res.json(products));
app.get("/api/orders",(req,res)=>res.json(orders));

app.post("/api/orders",(req,res)=>{
  let order = req.body;
  order.id = orders.length+1;
  order.date = new Date().toLocaleString("zh-TW"); // ✅ 新增下單時間
  orders.push(order);
  // 減少庫存
  order.items.forEach(i=>{
    let p = products.find(x=>x.id===i.id);
    if(p) p.stock -= i.qty;
  });
  res.send("訂單已送出！");
});

// ================= 後台登入 =================
app.get("/admin/login", (req, res) => {
  res.send(`
  <!DOCTYPE html>
  <html lang="zh-TW">
  <head>
    <meta charset="UTF-8">
    <title>後台登入</title>
    <style>
      body {
        font-family: Arial, sans-serif;
        background: linear-gradient(135deg, #74ebd5 0%, #ACB6E5 100%);
        display: flex;
        justify-content: center;
        align-items: center;
        height: 100vh;
        margin: 0;
      }
      .login-box {
        background: #fff;
        padding: 30px 40px;
        border-radius: 12px;
        box-shadow: 0 4px 10px rgba(0,0,0,0.1);
        width: 300px;
        text-align: center;
      }
      .login-box h2 {
        margin-bottom: 20px;
        color: #333;
      }
      .login-box input {
        width: 100%;
        padding: 10px;
        margin: 10px 0;
        border: 1px solid #ccc;
        border-radius: 6px;
        font-size: 14px;
      }
      .login-box button {
        width: 100%;
        padding: 10px;
        background: #4CAF50;
        color: #fff;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        font-size: 16px;
        margin-top: 10px;
      }
      .login-box button:hover {
        background: #45a049;
      }
    </style>
  </head>
  <body>
    <div class="login-box">
      <h2>後台登入</h2>
      <form method="post" action="/admin/login">
        <input type="text" name="username" placeholder="帳號" required>
        <input type="password" name="password" placeholder="密碼" required>
        <button type="submit">登入</button>
      </form>
    </div>
  </body>
  </html>
  `);
});


app.post("/admin/login", (req, res) => {
  const { username, password } = req.body;
  if(username==="admin" && password==="1234Qqqq"){  //==== password is here
    req.session.admin = true;
    res.redirect("/admin");
  } else {
    res.send("帳號或密碼錯誤");
  }
});

// Middleware 確認是否登入
function requireLogin(req, res, next){
  if(req.session.admin){ next(); } else { res.redirect("/admin/login"); }
}

// ================= 後台首頁 =================
app.get("/admin", requireLogin, (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="zh-Hant">
    <head>
      <meta charset="UTF-8">
      <title>後台首頁</title>
      <style>
        body { font-family: Arial, sans-serif; background:#f4f6f9; margin:0; padding:0; }
        .container { max-width: 600px; margin: 80px auto; background:#fff; padding:30px; border-radius:12px; box-shadow:0 4px 12px rgba(0,0,0,0.1); text-align:center; }
        h1 { margin-bottom: 30px; color:#333; }
        .menu { display:flex; flex-direction:column; gap:15px; }
        .menu a { display:block; text-decoration:none; padding:12px; border-radius:8px; font-size:18px; font-weight:bold; color:white; transition:0.2s; }
        .menu a:nth-child(1) { background:#4CAF50; }
        .menu a:nth-child(1):hover { background:#45a049; }
        .menu a:nth-child(2) { background:#2196F3; }
        .menu a:nth-child(2):hover { background:#1976D2; }
        .menu a:nth-child(3) { background:#f44336; }
        .menu a:nth-child(3):hover { background:#d32f2f; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>後台首頁</h1>
        <div class="menu">
          <a href="/admin/products">商品管理</a>
          <a href="/admin/orders">訂單管理</a>
          <a href="/admin/logout">登出</a>
        </div>
      </div>
    </body>
    </html>
  `);
});


// ================= 商品管理 =================
app.get("/admin/products", requireLogin, (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="zh-Hant">
    <head>
      <meta charset="UTF-8">
      <title>商品管理</title>
      <style>
        body { font-family: Arial, sans-serif; background:#f4f6f9; margin:0; padding:20px; }
        .container { max-width: 900px; margin: 30px auto; background:#fff; padding:30px; border-radius:12px; box-shadow:0 4px 12px rgba(0,0,0,0.1); }
        h1 { text-align:center; margin-bottom:25px; color:#333; }
        
        form { display:grid; grid-template-columns: 1fr 1fr; gap:15px; margin-bottom:30px; }
        form label { font-weight:bold; }
        form input { padding:8px; border:1px solid #ccc; border-radius:6px; width:100%; }
        form button { grid-column:1 / span 2; padding:12px; background:#4CAF50; color:white; font-size:16px; border:none; border-radius:8px; cursor:pointer; transition:0.2s; }
        form button:hover { background:#45a049; }

        table { width:100%; border-collapse:collapse; margin-top:20px; }
        th, td { padding:10px; border:1px solid #ddd; text-align:center; }
        th { background:#f0f0f0; }
        tr:hover { background:#f9f9f9; }
        img { border-radius:4px; }

        .delete-btn { color:#fff; background:#f44336; padding:6px 12px; border-radius:6px; text-decoration:none; transition:0.2s; }
        .delete-btn:hover { background:#d32f2f; }

        .back-link { display:inline-block; margin-top:20px; text-decoration:none; padding:10px 15px; background:#2196F3; color:white; border-radius:8px; transition:0.2s; }
        .back-link:hover { background:#1976D2; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>商品管理</h1>
        
        <form method="post" action="/admin/products/add">
          <div>
            <label>名稱:</label>
            <input name="name" required>
          </div>
          <div>
            <label>價格:</label>
            <input name="price" type="number" required>
          </div>
          <div>
            <label>數量:</label>
            <input name="stock" type="number" required>
          </div>
          <div>
            <label>圖片URL:</label>
            <input name="image" required>
          </div>
          <button type="submit">新增商品</button>
        </form>

        <table>
          <tr><th>ID</th><th>名稱</th><th>價格</th><th>數量</th><th>圖片</th><th>操作</th></tr>
          ${products.map(p=>`
            <tr>
              <td>${p.id}</td>
              <td>${p.name}</td>
              <td>${p.price}</td>
              <td>${p.stock}</td>
              <td><img src="${p.image}" width="50"></td>
              <td><a href="/admin/products/delete/${p.id}" class="delete-btn">刪除</a></td>
            </tr>
          `).join('')}
        </table>

        <a href="/admin" class="back-link">⬅ 返回首頁</a>
      </div>
    </body>
    </html>
  `);
});


app.post("/admin/products/add", requireLogin, (req,res)=>{
  let {name,price,stock,image} = req.body;
  products.push({id:products.length+1,name,price:parseInt(price),stock:parseInt(stock),image});
  res.redirect("/admin/products");
});

app.get("/admin/products/delete/:id", requireLogin, (req,res)=>{
  let id = parseInt(req.params.id);
  products = products.filter(p=>p.id!==id);
  res.redirect("/admin/products");
});

// ================= 訂單管理 =================
// 📌 訂單管理頁面
app.get("/admin/orders", requireLogin, (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="zh-Hant">
    <head>
      <meta charset="UTF-8">
      <title>訂單管理</title>
      <style>
        body { font-family: Arial, sans-serif; background:#f4f6f9; margin:0; padding:20px; }
        .container { max-width: 1000px; margin: 30px auto; background:#fff; padding:30px; border-radius:12px; box-shadow:0 4px 12px rgba(0,0,0,0.1); }
        h1 { text-align:center; margin-bottom:25px; color:#333; }

        table { width:100%; border-collapse:collapse; margin-top:20px; }
        th, td { padding:10px; border:1px solid #ddd; text-align:center; vertical-align:top; }
        th { background:#f0f0f0; }
        tr:hover { background:#f9f9f9; }
        ul { list-style:none; padding:0; margin:0; }
        li { margin:4px 0; }
        
        .back-link { display:inline-block; margin-top:20px; text-decoration:none; padding:10px 15px; background:#2196F3; color:white; border-radius:8px; transition:0.2s; }
        .back-link:hover { background:#1976D2; }

        .total-box { font-weight:bold; color:#d32f2f; }
        .delete-btn { background:#f44336; color:white; border:none; padding:6px 12px; border-radius:6px; cursor:pointer; transition:0.2s; }
        .delete-btn:hover { background:#c62828; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>訂單管理</h1>
        <table>
          <tr>
            <th>ID</th>
            <th>姓名</th>
            <th>地址</th>
            <th>電話</th>
            <th>商品明細</th>
            <th>總金額</th>
            <th>操作</th>
          </tr>
          ${orders.map(o=>{
            let total = o.items.reduce((sum,i)=> sum + i.price * i.qty, 0);
            return `
              <tr>
                <td>${o.id}</td>
                <td>${o.name}</td>
                <td>${o.address}</td>
                <td>${o.phone}</td>
                <td>
                  <ul>
                    ${o.items.map(i=>`<li>${i.name} x ${i.qty} = ${i.price * i.qty} 元</li>`).join('')}
                  </ul>
                </td>
                <td class="total-box">${total} 元</td>
                <td>
                  <form method="POST" action="/admin/orders/delete/${o.id}" onsubmit="return confirm('確定要刪除此訂單嗎？')">
                    <button type="submit" class="delete-btn">刪除</button>
                  </form>
                </td>
              </tr>
            `;
          }).join('')}
        </table>

        <a href="/admin" class="back-link">⬅ 返回首頁</a>
      </div>
    </body>
    </html>
  `);
});

// 📌 刪除訂單 + 補回庫存
app.post("/admin/orders/delete/:id", requireLogin, (req, res) => {
  let id = parseInt(req.params.id);
  let order = orders.find(o => o.id === id);

  if (order) {
    // 補回庫存
    order.items.forEach(item => {
      let product = products.find(p => p.id === item.id);
      if (product) {
        product.stock += item.qty;
      }
    });

    // 刪除訂單
    orders = orders.filter(o => o.id !== id);
  }

  res.redirect("/admin/orders");
});


// 📌 刪除訂單的路由
app.post("/admin/orders/delete/:id", requireLogin, (req, res) => {
  let id = parseInt(req.params.id);
  orders = orders.filter(o => o.id !== id);
  res.redirect("/admin/orders");
});



// ================= 後台登出 =================
app.get("/admin/login", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="zh-Hant">
    <head>
      <meta charset="UTF-8">
      <title>後台登入</title>
      <style>
        body { 
          font-family: Arial, sans-serif; 
          background: linear-gradient(135deg, #74ebd5, #ACB6E5); 
          display:flex; 
          justify-content:center; 
          align-items:center; 
          height:100vh; 
          margin:0;
        }
        .login-box { 
          background:#fff; 
          padding:40px; 
          border-radius:12px; 
          box-shadow:0 6px 15px rgba(0,0,0,0.15); 
          width:320px; 
          text-align:center;
        }
        h1 { margin-bottom:25px; color:#333; font-size:24px; }
        input { 
          width:100%; 
          padding:12px; 
          margin:10px 0; 
          border:1px solid #ccc; 
          border-radius:8px; 
          font-size:14px; 
        }
        button { 
          width:100%; 
          padding:12px; 
          background:#2196F3; 
          border:none; 
          border-radius:8px; 
          color:#fff; 
          font-size:16px; 
          cursor:pointer; 
          transition:0.2s;
        }
        button:hover { background:#1976D2; }
        .error { color:red; margin-top:10px; font-size:14px; }
      </style>
    </head>
    <body>
      <div class="login-box">
        <h1>後台登入</h1>
        <form method="post" action="/admin/login">
          <input type="text" name="username" placeholder="帳號" required>
          <input type="password" name="password" placeholder="密碼" required>
          <button type="submit">登入</button>
        </form>
        ${req.query.error ? `<div class="error">帳號或密碼錯誤</div>` : ""}
      </div>
    </body>
    </html>
  `);
});

//================== 導回登入介面 ============== 
app.get("/admin/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/admin/login");
  });
});

// 啟動伺服器
app.listen(3000,()=>console.log("伺服器啟動 http://localhost:3000"));
