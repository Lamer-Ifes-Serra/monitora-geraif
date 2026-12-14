import { useState } from 'react';
import { Page, TabBar } from '@/components/geraif';
import { UsersManager } from '@/components/UsersManager';
import { useAuth } from '@/lib/auth';
import { AccountInfo } from '@/components/AccountInfo';

const TABS = [
  { id: 'usuarios', label: 'Usuários' },
  { id: 'conta', label: 'Informações da conta' },
];

export default function Settings() {
  const { can } = useAuth();
  const tabs = TABS.filter((t) => t.id !== 'usuarios' || can('manage_users'));
  const [tab, setTab] = useState(tabs[0]!.id);

  return (
    <Page>
      <TabBar tabs={tabs} active={tab} onChange={setTab} />
      {tab === 'usuarios' && can('manage_users') && <UsersManager />}
      {tab === 'conta' && <AccountInfo />}
    </Page>
  );
}
