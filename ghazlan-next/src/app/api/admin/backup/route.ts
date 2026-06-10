import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { RowDataPacket } from 'mysql2';

export async function GET() {
  try {
    const user = await getSession();
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
    }

    // Get all tables
    const tablesResult = await query<RowDataPacket[]>('SHOW TABLES');
    if (!tablesResult || tablesResult.length === 0) {
      return NextResponse.json({ error: 'لا توجد جداول في قاعدة البيانات' }, { status: 500 });
    }

    const dbNameKey = Object.keys(tablesResult[0])[0];
    const tableNames = tablesResult.map(row => row[dbNameKey]);

    let sqlDump = `-- Ghazlan Net Database Backup\n`;
    sqlDump += `-- Generated: ${new Date().toISOString()}\n`;
    sqlDump += `-- Host: Local MySQL\n\n`;
    sqlDump += `SET FOREIGN_KEY_CHECKS = 0;\n\n`;

    for (const tableName of tableNames) {
      // Skip views if they exist (views don't support standard INSERT)
      const tableStatusResult = await query<RowDataPacket[]>(`SHOW TABLE STATUS LIKE '${tableName}'`);
      const isView = tableStatusResult && tableStatusResult.length > 0 && tableStatusResult[0].Comment === 'VIEW';
      
      sqlDump += `-- ------------------------------------------------------\n`;
      sqlDump += `-- Table structure for table \`${tableName}\`\n`;
      sqlDump += `-- ------------------------------------------------------\n\n`;

      // Get create table statement
      const createTableResult = await query<RowDataPacket[]>(`SHOW CREATE TABLE \`${tableName}\``);
      if (createTableResult && createTableResult.length > 0) {
        const createSql = createTableResult[0]['Create Table'] || createTableResult[0]['Create View'];
        sqlDump += `DROP TABLE IF EXISTS \`${tableName}\`;\n`;
        sqlDump += `${createSql};\n\n`;
      }

      if (isView) {
        sqlDump += `-- (Skipping data dump for VIEW \`${tableName}\`)\n\n`;
        continue;
      }

      sqlDump += `-- Dumping data for table \`${tableName}\`\n`;
      // Get all rows
      const rows = await query<RowDataPacket[]>(`SELECT * FROM \`${tableName}\``);
      if (rows && rows.length > 0) {
        sqlDump += `INSERT INTO \`${tableName}\` VALUES \n`;
        const valueStrings: string[] = [];

        for (const row of rows) {
          const rowValues = Object.values(row).map(val => {
            if (val === null || val === undefined) {
              return 'NULL';
            }
            if (typeof val === 'number') {
              return val;
            }
            if (typeof val === 'boolean') {
              return val ? 1 : 0;
            }
            if (val instanceof Date) {
              // Format Date properly for MySQL
              const year = val.getFullYear();
              const month = String(val.getMonth() + 1).padStart(2, '0');
              const day = String(val.getDate()).padStart(2, '0');
              const hours = String(val.getHours()).padStart(2, '0');
              const minutes = String(val.getMinutes()).padStart(2, '0');
              const seconds = String(val.getSeconds()).padStart(2, '0');
              return `'${year}-${month}-${day} ${hours}:${minutes}:${seconds}'`;
            }
            if (Buffer.isBuffer(val)) {
              return `X'${val.toString('hex')}'`;
            }
            // String: escape quotes and backslashes
            const escaped = String(val).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
            return `'${escaped}'`;
          });
          valueStrings.push(`(${rowValues.join(', ')})`);
        }

        sqlDump += valueStrings.join(',\n') + ';\n\n';
      } else {
        sqlDump += `-- (Table is empty)\n\n`;
      }
    }

    sqlDump += `SET FOREIGN_KEY_CHECKS = 1;\n`;

    // Stream download with timestamp
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
    const filename = `ghazlan_backup_${dateStr}_${timeStr}.sql`;
    
    return new NextResponse(sqlDump, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });

  } catch (error: any) {
    console.error('Backup error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء إنشاء النسخة الاحتياطية', details: error.message },
      { status: 500 }
    );
  }
}
