// src/app/api/upload/route.ts

import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx'];

export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData();
        const file = formData.get('file') as File | null;

        if (!file) {
            return NextResponse.json({ message: 'Nenhum arquivo enviado.' }, { status: 400 });
        }
        
        if (file.size > MAX_FILE_SIZE_BYTES) {
            return NextResponse.json({ message: `Arquivo muito grande. Limite de ${MAX_FILE_SIZE_BYTES / 1024 / 1024}MB.` }, { status: 413 });
        }

        const originalFilename = file.name;
        const fileExtension = path.extname(originalFilename).toLowerCase();
        
       
        if (!ALLOWED_EXTENSIONS.includes(fileExtension)) {
            return NextResponse.json({ 
                message: `Tipo de arquivo não permitido. Apenas ${ALLOWED_EXTENSIONS.join(', ')} são aceitos.`,
                error: `Extensão: ${fileExtension}`
            }, { status: 400 });
        }

        
        if (!fs.existsSync(UPLOAD_DIR)) {
            fs.mkdirSync(UPLOAD_DIR, { recursive: true });
        }

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

       
        const safeFilenameBase = path.basename(originalFilename, fileExtension).replace(/[^a-zA-Z0-9_-]/g, '_');
        const uniqueFilename = `${Date.now()}-${safeFilenameBase}${fileExtension}`;
        const filePath = path.join(UPLOAD_DIR, uniqueFilename);

        
        await fs.promises.writeFile(filePath, buffer);

        
        const databasePath = `/uploads/${uniqueFilename}`; 
        
        return NextResponse.json({
            message: 'Upload realizado com sucesso!',
            databasePath: databasePath,
        }, { status: 200 });

    } catch (error) {
        console.error('ERRO FATAL ao processar upload:', error);
        return NextResponse.json({ 
            message: 'Falha interna do servidor ao processar o upload.',
            error: error instanceof Error ? error.message : 'Erro desconhecido'
        }, { status: 500 });
    }
}