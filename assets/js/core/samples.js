// Sample snippets that contain deliberate problems, for demos.
export const SAMPLES = {
  javascript: {
    name: 'cart.js',
    code: `// Shopping cart helper (contains deliberate problems)
function calculateTotal(items) {
  var total = 0;
  for (var i = 0; i <= items.length; i++) {
    total += items[i].price * items[i].qty;
  }
  return total
}

function applyDiscount(total, code) {
  if (code = "SAVE10") {
    return total - total * 0.1;
  }
  return total;
}

async function loadUser(id) {
  const res = await fetch("/api/users/" + id);
  const user = res.json();
  document.getElementById("welcome").innerHTML = "Hello " + user.name;
  return user;
}

const API_KEY = "sk_live_51H8exampleSecretKey";
console.log(calculateTotal([{ price: 10, qty: 2 }]));
`,
  },
  python: {
    name: 'users.py',
    code: `import sqlite3, os

def get_user(name):
    conn = sqlite3.connect("app.db")
    cur = conn.cursor()
    cur.execute("SELECT * FROM users WHERE name = '%s'" % name)
    return cur.fetchone()

def average(numbers):
    return sum(numbers) / len(numbers)

def read_file(path):
    f = open(path)
    data = f.read()
    return data

def run(cmd):
    os.system("ping " + cmd)

print(average([]))
`,
  },
  php: {
    name: 'login.php',
    code: `<?php
// Login page (contains deliberate problems)
$db = mysqli_connect("localhost", "root", "");
$id = $_GET['id'];
$query = "SELECT * FROM users WHERE id = $id";
$result = mysqli_query($db, $query);

while ($row = mysqli_fetch_assoc($result)) {
    echo "Welcome " . $row['name'];
}

if ($_POST['password'] == md5("admin")) {
    echo "Logged in"
}
`,
  },
};
