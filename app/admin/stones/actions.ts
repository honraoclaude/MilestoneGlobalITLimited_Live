'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { deleteStone, setStoneStatus } from '@/lib/db'

async function change(run: () => void) {
  const token = (await cookies()).get('admin_auth')?.value
  if (!token || token !== process.env.ADMIN_SECRET) throw new Error('Not signed in')
  run()
  revalidatePath('/admin/stones')
}

export async function approve(id: number) { await change(() => setStoneStatus(id, 'approved')) }
export async function hide(id: number) { await change(() => setStoneStatus(id, 'pending')) }
export async function remove(id: number) { await change(() => deleteStone(id)) }
