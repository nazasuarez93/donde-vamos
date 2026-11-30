'use client';

import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Group } from '@/lib/types';

export default function EnterGroupButton({ group }: { group: Group }) {
  const router = useRouter();
  async function enter() {
    const { error } = await createClient().rpc('set_current_group', { p_group: group.id });
    if (!error) {
      router.replace('/');
      router.refresh();
    }
  }
  return (
    <button type="button" className="btn btn-suave btn-bloque" onClick={enter}>
      Entrar a {group.name}
    </button>
  );
}
