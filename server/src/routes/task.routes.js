const express = require('express');
const {
  getTasks,
  getTaskBoard,
  createTask,
  updateTask,
  deleteTask
} = require('../controllers/task.controller');
const { authGuard } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(authGuard);

router.get('/board', getTaskBoard);
router.get('/', getTasks);
router.post('/', createTask);
router.put('/:id', updateTask);
router.delete('/:id', deleteTask);

module.exports = router;
