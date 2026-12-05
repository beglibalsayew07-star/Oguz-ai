import PageHeader from '../components/PageHeader.jsx';
import AIAssistantChat from '../components/AIAssistantChat.jsx';

export default function AIAssistantPage() {
  return (
    <div>
      <PageHeader
        title="Emeli aň kömekçisi"
        description="Okuwda, testde we akademiki meselelerde kömek alyň."
      />
      <AIAssistantChat />
    </div>
  );
}
