const fs = require("node:fs");
const url1 = require("node:url");
const path = require("node:path");
const zlib = require("node:zlib");
const http = require("node:http");
const { log } = require("node:console");
let port = 3000;
// 1
// const filePath = path.resolve("./big.txt")

// const readStream = fs.createReadStream(filePath,{encoding:"utf8"})

// readStream.on("data",(chunk)=>{
//     console.log({chunk});
//     console.log("log each chunk");

// });

// readStream.on("readable",()=>{
//     console.log("+++++++++++++");
//     console.log({message : "readable"});
//     readStream.read()
//     console.log("+++++++++++++");
// });
// 2 + 3
// const filePath2 = path.resolve("./source.txt")
// const destPath = path.resolve("./dest.txt")
// const destZipPath = path.resolve("./destZipPath.txt.gz");
// const zip = zlib.createGzip();

// const readStream2 = fs.createReadStream(filePath2,{encoding:"utf8"})
// const writeStream = fs.createWriteStream(destPath);
// const readStream3 = fs.createReadStream(destPath,{encoding:"utf8"})

// const writeZipStream = fs.createWriteStream(destZipPath);

// readStream2.on("data",(chunk)=>{
//     console.log({chunk});

//     writeStream.write(chunk)
//     console.log("file copied using stream");

// });
// readStream3.on("data",(chunk1)=>{
//     console.log({chunk1});

    

// });

// readStream3.pipe(zip).pipe(writeZipStream);

// part2
const usersFile = path.resolve(__dirname, 'users.json');

// function to read users from the file
function readUsers() {
    try {
        const data = fs.readFileSync(usersFile, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading users file:', error);
        return [];
    }};
// function to write new users
function writeUsers(users) {
    try {
        fs.writeFileSync(usersFile, JSON.stringify(users), 'utf-8');
    } catch (error) {
        console.error('Error writing users file:', error);
    }
}

// function to validate data
function validateUserData(name, email, age, isUpdate = false) {
    errors = [];

    if (!isUpdate) {
        if (name === undefined) {
            errors.push('Name is required');
        }
        if (email === undefined) {
            errors.push('Email is required');
        }
        if (age === undefined || age === null) {
            errors.push('Age is required');
        }
    }

    if (name !== undefined) {
        if (name.trim() === '') {
            errors.push('Name cannot be empty');
        }
    }

    if (email !== undefined) {
        const trimmedEmail = email.trim();
        if (trimmedEmail === '') {
            errors.push('Email cannot be empty');
        } else if (!trimmedEmail.includes('@')) {
            errors.push('Email must contain "@" symbol');
        }
    }

    if (age !== undefined && age !== null) {
        if (typeof age !== 'number' || isNaN(age)) {
            errors.push('Age must be a valid number');
        } else if (age < 0) {
            errors.push('Age must be a non-negative number');
        }
    }


    return errors;
}


const server = http.createServer((req, res) => {
  const { url, method } = req;

  console.log({ method, url });
  if (url === "/" && method === "GET") {
    res.writeHead(200, { "content-type": "text/html" });
    res.write("<h1>landing page </h1>");
    res.end();
  } else if (url === "/signup" && method === "POST") {
       let data = "";
    req.on("data", (chunk) => {
      console.log(chunk);
      data += chunk.toString();
    });
    req.on("end", () => {
      console.log({ data: JSON.parse(data) });
      const { name, age, email } = JSON.parse(data);
      const users =readUsers();
      console.log({users});  
      const checkUserExist = users.find((user) => {
        return user.email == email;
      });
      if (checkUserExist) {
        res.writeHead(409, { "content-type": "application/json" });
        res.write(
          JSON.stringify({ message: "EMAIL ALREADY EXISTS", checkUserExist })
        );
        res.end();
      } else {
                  const newUser = {
                    id: users.length > 0 ? users[users.length - 1].id + 1 : 1,
                    name,
                    email,
                    age
                       };
        users.push(newUser)
         writeUsers(users); 
        res.writeHead(201, { "content-type": "application/json" });
        res.write(
          JSON.stringify({ message: "User added successfully", user:newUser })
        );
        res.end();
      }
    });
 } else if (method === 'PATCH' && url.startsWith('/users/')) {
        const id = Number(url.split('/')[2]);
        if (isNaN(id)) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Invalid user ID, Id must be a number' }));
            return;
        }

        let data = '';
        req.on('data', chunk => {
            data += chunk.toString();
        });
        req.on('end', () => {
            try {
                const updates = JSON.parse(data);
                const users = readUsers();
                const userIndex = users.findIndex(user => user.id === id);
                if (userIndex === -1) {
                    res.writeHead(404, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'User not found' }));
                    return;
                }                             let message=[];

                const errors = validateUserData(updates.name, updates.email, updates.age, true);
                if (updates.email) {

                    //check if email already exists
                    const emailExists = users.some(user => user.email === updates.email && user.id !== id);
                    if (emailExists) {             


                        res.writeHead(409, { 'Content-Type': 'application/json' });
                        res.end(JSON.stringify({ error: 'Email already exists' }));
                        return;
                    }
                    else {
                    users[userIndex].email = updates.email;
                    message.push("Email updated successfully")

                    }
                }
                if (updates.name) {
                    users[userIndex].name = updates.name;
                }                    message.push("Name updated successfully")
                    
                
                    

                if (updates.age) {
                    users[userIndex].age = updates.age;
                     message.push("Age updated successfully")
                }

                writeUsers(users);

                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ message: message, user: users[userIndex] }));

            } catch (error) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid update data' }));
            }
        });
      }
    else if (method === 'DELETE' && url.startsWith('/users/')) {
        const id = Number(url.split('/')[2]);
        if (isNaN(id)) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Invalid user ID, Id must be a number' }));
            return;
        }
        const users = readUsers();
        const userIndex = users.findIndex(user => user.id === id);
        if (userIndex === -1) {
            res.writeHead(404, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'User not found' }));
            return;
        }
        users.splice(userIndex, 1);
        writeUsers(users);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ message: 'User deleted successfully' }));
    }
    else if (method === 'GET' && url === '/users') {
        const users = readUsers();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(users));
    }
    else if (method === 'GET' && url.startsWith('/users/')) {
        const id = Number(url.split('/')[2]);
        if (isNaN(id)) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Invalid user ID, Id must be a number' }));
            return;
        }
        const users = readUsers();
        const user = users.find(user => user.id === id);
        if (!user) {
            res.writeHead(404, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'User not found' }));
            return;
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(user));
  
      }

else {
    res.writeHead(404, { "content-type": "text/html" });
    res.write("<h1> invalid routing </h1>");
    res.end();
  }
});
server.listen(port, "localHost", 511, () => {
  console.log(`server is running 😎 ${port}`);
});
server.on("close", () => {
  fs.writeFile(
    path.resolve("./error.txt"),
    `\n @@@ server is closed at ${Date.now()} `,
    { flag: "a" },
    (error) => {}
  );
  console.log("server is closed");
});

server.on("error", (error) => {
  console.log(error);
  if (error.code == "EADDRINUSE") {
    ++port;
    server.listen(port, "localHost", 511, () => {
      console.log(`server is running 😎 ${port}`);
    });
  } else {
    server.close();
  }
});
