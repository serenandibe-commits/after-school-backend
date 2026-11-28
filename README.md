# Serena's Skill Studio - Back-End (Express.js)

CST3144 Full Stack Development coursework - M00872915

- GitHub repository: https://github.com/serenandibe-commits/after-school-backend
- All lessons route (Render): https://m00872915-after-school.onrender.com/lessons

## Routes
| Method | Route | What it does |
|---|---|---|
| GET | /lessons | all lessons as JSON |
| POST | /orders | saves a new order |
| PUT | /lessons/:id | updates any attribute of a lesson |
| GET | /search?q=text | searches topic, location, price and spaces (challenge) |
| GET | /teachers | all teachers (challenge) |
| GET | /teachers/:id/lessons | lessons taught by one teacher (challenge) |
| GET | /enrolment/:lessonid | number of spaces bought for a lesson (challenge) |
| GET | /images/:file | lesson image, or an error message if it does not exist |

## Running
- `npm install`
- `MONGODB_URI="your connection string" npm run seed` (fills the database)
- `MONGODB_URI="your connection string" npm start`
- `MONGODB_URI="your connection string" npm run export` (exports collections to db-export/)
