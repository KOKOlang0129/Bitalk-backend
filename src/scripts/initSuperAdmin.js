const { default: mongoose } = require('mongoose');
const dbConfig = require('../config/db.config');
const bcrypt = require('bcrypt');
const db = require('../models');
const { User, UserTypeEnum } = db.user;

const adminInfo = {
  password: 'admin123',
  name: 'Quản lý cao cấp',
  email: 'admin@gmail.com',
  username: 'SuperAdmin',
  userType: UserTypeEnum.SUPER_ADMIN,
  phone: '0987654321',
  age: 25,
};

const clearDatabase = async () => {
  await mongoose.connection.dropDatabase();
  console.log('Database cleared');
};

async function seedEmployee() {
  adminInfo.password = await bcrypt.hash(adminInfo.password, 10);
  await User.create(adminInfo);
  console.log('employee seeded');
}

const CONNECTION_STRING = `${dbConfig.URI}`;
const clientOptions = {
  dbName: dbConfig.DB_NAME,
  maxPoolSize: 50,
};

const connectDb = async () => {
  return mongoose.connect(CONNECTION_STRING, clientOptions);
};

connectDb().then(async () => {
  await clearDatabase();
  await seedEmployee();
});
