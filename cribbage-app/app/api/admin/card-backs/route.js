import { requireAdmin } from '@/lib/account';
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const CONFIG_FILE = path.join(process.cwd(), 'data', 'disabled-card-backs.json');

function getDisabledIds() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    }
  } catch (e) {
    console.error('Error reading disabled card backs:', e);
  }
  return [];
}

function saveDisabledIds(ids) {
  const dataDir = path.dirname(CONFIG_FILE);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(ids, null, 2));
}

// GET — return list of disabled card back IDs (public, no auth needed)
export async function GET() {
  return NextResponse.json({ success: true, disabledIds: getDisabledIds() });
}

// POST — toggle a card back's disabled status (admin only)
export async function POST(request) {
  try {
    const rejection = await requireAdmin(request);
    if (rejection) return rejection;
    const { cardBackId, disabled } = await request.json();
    const disabledIds = getDisabledIds();

    if (disabled && !disabledIds.includes(cardBackId)) {
      disabledIds.push(cardBackId);
    } else if (!disabled) {
      const idx = disabledIds.indexOf(cardBackId);
      if (idx !== -1) disabledIds.splice(idx, 1);
    }

    saveDisabledIds(disabledIds);

    return NextResponse.json({ success: true, disabledIds });
  } catch (error) {
    console.error('Error updating card back config:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
