import { useNavigate, useParams } from 'react-router-dom';
import { ChatWindow } from '../components/ChatWindow';

/** /direct/:id - yakka suhbat sahifasi. */
export default function Chat() {
  const { id } = useParams();
  const navigate = useNavigate();
  return <ChatWindow conversationId={Number(id)} onBack={() => navigate('/direct')} />;
}
