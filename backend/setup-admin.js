import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';

const uri = 'mongodb://127.0.0.1:27017/codearena';

async function createAdmin() {
  try {
    await mongoose.connect(uri);
    console.log('Connected to MongoDB');
    
    const adminUsername = 'admin_test1';
    const existingAdmin = await User.findOne({ username: adminUsername });
    
    if (existingAdmin) {
      console.log(`Admin user "${adminUsername}" already exists.`);
      // Update role to admin just in case
      existingAdmin.role = 'admin';
      await existingAdmin.save();
      console.log('Role ensured as admin.');
    } else {
      const hashedPassword = await bcrypt.hash('password123', 10);
      const newAdmin = new User({
        username: adminUsername,
        email: 'admin_test1@example.com',
        password: 'password123', // User model has pre-save hook to hash it
        role: 'admin'
      });
      
      await newAdmin.save();
      console.log(`Admin user "${adminUsername}" created successfully with password "password123".`);
    }
    
    await mongoose.disconnect();
  } catch (error) {
    console.error('Error:', error);
  }
}

createAdmin();
