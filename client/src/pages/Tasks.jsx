import { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';

const COLUMNS = [
  { id: 'TODO', title: 'To Do', color: 'bg-slate-100', dot: 'bg-slate-400' },
  { id: 'IN_PROGRESS', title: 'In Progress', color: 'bg-blue-50', dot: 'bg-blue-500' },
  { id: 'DONE', title: 'Done', color: 'bg-green-50', dot: 'bg-green-500' }
];

const Tasks = () => {
  const [board, setBoard] = useState({ TODO: [], IN_PROGRESS: [], DONE: [] });
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const { register, handleSubmit, reset } = useForm();

  const fetchBoard = async () => {
    try {
      setLoading(true);
      const res = await api.get('/tasks/board');
      setBoard(res.data.data);
    } catch (error) {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBoard();
  }, []);

  const onDragEnd = async (result) => {
    const { source, destination, draggableId } = result;

    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const sourceCol = [...board[source.droppableId]];
    const destCol = [...board[destination.droppableId]];
    const [movedTask] = sourceCol.splice(source.index, 1);

    movedTask.status = destination.droppableId;
    destCol.splice(destination.index, 0, movedTask);

    setBoard({
      ...board,
      [source.droppableId]: sourceCol,
      [destination.droppableId]: destCol
    });

    try {
      await api.put(`/tasks/${draggableId}`, { status: destination.droppableId });
      toast.success('Task status updated');
    } catch (error) {
      toast.error('Failed to update task');
      fetchBoard(); // Revert on fail
    }
  };

  const onSubmit = async (data) => {
    try {
      await api.post('/tasks', data);
      toast.success('Task created');
      setIsModalOpen(false);
      reset();
      fetchBoard();
    } catch (error) {
      toast.error('Failed to create task');
    }
  };

  return (
    <div className="space-y-6 h-full flex flex-col animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Task Board</h2>
          <p className="text-slate-500">Manage your tasks with Kanban flow.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" /> Add Task
        </button>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center text-slate-500">Loading board...</div>
      ) : (
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1 min-h-[500px]">
            {COLUMNS.map(col => (
              <div key={col.id} className={`rounded-xl flex flex-col ${col.color} border border-slate-200/60`}>
                <div className="p-4 border-b border-slate-200/50 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${col.dot}`} />
                    <h3 className="font-semibold text-slate-700">{col.title}</h3>
                  </div>
                  <span className="bg-white text-slate-600 text-xs py-0.5 px-2 rounded-full shadow-sm font-medium">
                    {board[col.id]?.length || 0}
                  </span>
                </div>
                
                <Droppable droppableId={col.id}>
                  {(provided, snapshot) => (
                    <div 
                      ref={provided.innerRef} 
                      {...provided.droppableProps}
                      className={`p-4 flex-1 transition-colors ${snapshot.isDraggingOver ? 'bg-slate-200/50' : ''}`}
                    >
                      {board[col.id]?.map((task, index) => (
                        <Draggable key={task.id} draggableId={task.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className={`card p-4 mb-3 cursor-grab active:cursor-grabbing ${snapshot.isDragging ? 'shadow-lg ring-2 ring-primary-500/50' : 'shadow-sm hover:shadow-md'}`}
                            >
                              <div className="flex justify-between items-start mb-2">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider
                                  ${task.priority === 'HIGH' ? 'bg-red-100 text-red-700' :
                                    task.priority === 'MEDIUM' ? 'bg-orange-100 text-orange-700' :
                                    'bg-slate-100 text-slate-700'}`}
                                >
                                  {task.priority}
                                </span>
                              </div>
                              <h4 className="font-semibold text-slate-900 mb-1">{task.title}</h4>
                              {task.description && (
                                <p className="text-sm text-slate-500 line-clamp-2 mb-3">{task.description}</p>
                              )}
                              {task.contact && (
                                <div className="text-xs text-slate-400 border-t border-slate-100 pt-2 mt-2">
                                  Linked: {task.contact.name}
                                </div>
                              )}
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            ))}
          </div>
        </DragDropContext>
      )}

      {/* Add Task Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold">Add New Task</h3>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Title *</label>
                <input {...register('title', { required: true })} className="input" placeholder="E.g. Follow up with client" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea {...register('description')} className="input min-h-[80px] py-2" placeholder="Task details..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Status</label>
                  <select {...register('status')} className="input">
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="DONE">Done</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Priority</label>
                  <select {...register('priority')} className="input">
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Due Date</label>
                <input type="date" {...register('dueDate')} className="input" />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Save Task</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tasks;
