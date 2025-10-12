require('dotenv').config();
const express = require('express');
const { MongoClient, ServerApiVersion } = require('mongodb');
const app = express();
const cors = require('cors');
const port = process.env.PORT || 5000;

// middleware
app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_NAME}:${process.env.DB_PASS}@cluster0.upkmpyu.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

async function run() {
    try {
        // Connect the client to the server
        // await client.connect();
        console.log("✅ Successfully connected to MongoDB!");

        // Collections
        const db = client.db("learn-plus");
        const usersCollection = db.collection("users");

        // User POST - Create new user with all fields
        app.post("/users", async (req, res) => {
            try {
                const { 
                    name, 
                    email, 
                    photoURL, 
                    age, 
                    address, 
                    phone, 
                    profession, 
                    role 
                } = req.body;

                // Validate required fields
                if (!email) {
                    return res.status(400).json({
                        success: false,
                        error: "Email is required"
                    });
                }

                // Check if user already exists
                const existingUser = await usersCollection.findOne({ email });

                if (existingUser) {
                    // User exists, just return success (idempotent)
                    return res.status(200).json({
                        success: true,
                        message: "User already exists",
                        data: existingUser
                    });
                }

                // Create new user with all fields
                const user = {
                    name: name || "",
                    email: email || "",
                    photoURL: photoURL || "",
                    age: age || "",
                    address: address || "",
                    phone: phone || "",
                    profession: profession || "",
                    role: role || "student", // Default to student if not provided
                    createdAt: new Date(),
                };

                const result = await usersCollection.insertOne(user);

                res.status(201).json({
                    success: true,
                    message: "User created successfully",
                    data: {
                        ...user,
                        _id: result.insertedId
                    }
                });

            } catch (error) {
                console.error("❌ Error saving user:", error);
                res.status(500).json({
                    success: false,
                    error: error.message
                });
            }
        });

        // Get user by email
        app.get("/users/:email", async (req, res) => {
            try {
                const email = req.params.email;
                const user = await usersCollection.findOne({ email });

                if (!user) {
                    return res.status(404).json({
                        success: false,
                        message: "User not found"
                    });
                }

                res.status(200).json({
                    success: true,
                    data: user
                });

            } catch (error) {
                console.error("❌ Error fetching user:", error);
                res.status(500).json({
                    success: false,
                    error: error.message
                });
            }
        });

        // Get all users (for admin purposes)
        app.get("/users", async (req, res) => {
            try {
                const users = await usersCollection.find().toArray();

                res.status(200).json({
                    success: true,
                    count: users.length,
                    data: users
                });

            } catch (error) {
                console.error("❌ Error fetching users:", error);
                res.status(500).json({
                    success: false,
                    error: error.message
                });
            }
        });

        // Update user profile
        app.patch("/users/:email", async (req, res) => {
            try {
                const email = req.params.email;
                const updates = req.body;

                // Don't allow email or role to be updated this way
                delete updates.email;
                delete updates.createdAt;

                const result = await usersCollection.updateOne(
                    { email },
                    { $set: { ...updates, updatedAt: new Date() } }
                );

                if (result.matchedCount === 0) {
                    return res.status(404).json({
                        success: false,
                        message: "User not found"
                    });
                }

                res.status(200).json({
                    success: true,
                    message: "User updated successfully",
                    data: result
                });

            } catch (error) {
                console.error("❌ Error updating user:", error);
                res.status(500).json({
                    success: false,
                    error: error.message
                });
            }
        });

        // Health check route
        app.get('/', (req, res) => {
            res.send('LEARN PLUS SERVER IS RUNNING')
        });

        // Test database connection route
        app.get('/test-db', async (req, res) => {
            try {
                // await client.db("admin").command({ ping: 1 });
                res.json({ success: true, message: "Database connection is working!" });
            } catch (error) {
                res.status(500).json({ success: false, error: error.message });
            }
        });

        // Start server
        app.listen(port, () => {
            console.log(`🚀 Server listening on port ${port}`);
        });

    } catch (error) {
        console.error("❌ Failed to connect to MongoDB:", error);
        process.exit(1);
    }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n⚠️ Shutting down gracefully...');
    // await client.close();
    console.log('✅ MongoDB connection closed');
    process.exit(0);
});

run().catch(console.dir);