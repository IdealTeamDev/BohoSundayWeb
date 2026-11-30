import { NextRequest, NextResponse } from 'next/server';
import { validateSession, hashPassword } from '@/lib/authStore';
import { supabase } from '@/lib/supabase';

// Helper for authorization
async function authCheck(req: NextRequest) {
  const token = req.headers.get('x-admin-token');
  const secret = process.env.ADMIN_SECRET_TOKEN;
  if (secret && token === secret) {
    return { id: 'legacy-admin', username: 'admin', role: 'admin' as const, name: 'Admin', is_active: true };
  }
  const user = await validateSession(token);
  // Only admins can manage staff
  if (!user || user.role !== 'admin') {
    return null;
  }
  return user;
}

export async function GET(req: NextRequest) {
  try {
    const adminUser = await authCheck(req);
    if (!adminUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

    const { data, error } = await supabase
      .from('staff_users')
      .select('id, name, username, role, is_active')
      .neq('role', 'promoter')
      .order('created_at', { ascending: true });
    
    if (error) throw error;
    
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching staff:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const adminUser = await authCheck(req);
    if (!adminUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

    const body = await req.json();
    const { name, username, pin, role } = body;

    if (!name || !username || !pin || !role) {
      return NextResponse.json({ error: 'Faltan campos' }, { status: 400 });
    }

    const { data, error } = await supabase.from('staff_users').insert([{
      name,
      username,
      pin_hash: hashPassword(pin),
      role,
      is_active: true
    }]).select('id, name, username, role, is_active').single();

    if (error) {
      if (error.code === '23505') { // Unique violation
        return NextResponse.json({ error: 'El nombre de usuario ya existe' }, { status: 400 });
      }
      throw error;
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Error creating staff:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const adminUser = await authCheck(req);
    if (!adminUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Missing ID' }, { status: 400 });
    }

    // Prevent deleting yourself
    if (id === adminUser.id) {
      return NextResponse.json({ error: 'Cannot delete yourself' }, { status: 400 });
    }

    const { data, error } = await supabase.from('staff_users').delete().eq('id', id).select();
    if (error) throw error;

    if (!data || data.length === 0) {
      return NextResponse.json({ error: 'No se eliminó ningún usuario. Verifica si existe el usuario o si hay un problema con las credenciales de base de datos.' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting staff:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const adminUser = await authCheck(req);
    if (!adminUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

    const body = await req.json();
    const { id, pin, is_active } = body;

    if (!id) {
      return NextResponse.json({ error: 'Faltan campos' }, { status: 400 });
    }

    const updateData: any = {};
    if (pin !== undefined) {
      updateData.pin_hash = hashPassword(pin);
    }
    if (is_active !== undefined) {
      updateData.is_active = is_active;
    }

    const { data, error } = await supabase
      .from('staff_users')
      .update(updateData)
      .eq('id', id)
      .select('id, name, username, role, is_active');

    if (error) throw error;

    return NextResponse.json({ success: true, data: data?.[0] });
  } catch (error) {
    console.error('Error updating staff:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
