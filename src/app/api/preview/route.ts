import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const filename = searchParams.get('filename');

        if (!filename) {
            return NextResponse.json(
                { message: 'Parâmetro filename obrigatório.' },
                { status: 400 }
            );
        }

        const safeFilename = path.basename(filename);
        const filePath = path.join(process.cwd(), 'uploads', safeFilename);

        console.log('🔍 Buscando:', filePath);

        if (!fs.existsSync(filePath)) {
            console.error('❌ Não encontrado:', filePath);
            
            const uploadsDir = path.join(process.cwd(), 'uploads');
            if (fs.existsSync(uploadsDir)) {
                const files = fs.readdirSync(uploadsDir);
                console.log('📁 Arquivos disponíveis:', files);
            }
            
            return NextResponse.json(
                { message: 'Arquivo não encontrado.', path: filePath },
                { status: 404 }
            );
        }

        const fileBuffer = await fs.promises.readFile(filePath);
        const fileExtension = path.extname(safeFilename).toLowerCase();
        
        let contentType = 'application/octet-stream';
        if (fileExtension === '.pdf') contentType = 'application/pdf';
        else if (fileExtension === '.doc') contentType = 'application/msword';
        else if (fileExtension === '.docx') contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

        console.log('✅ Arquivo encontrado! Tipo:', contentType, 'Tamanho:', fileBuffer.length);

        return new NextResponse(fileBuffer as any, {
            status: 200,
            headers: {
                'Content-Type': contentType,
                'Content-Length': fileBuffer.length.toString(),
                'Content-Disposition': `inline; filename="${encodeURIComponent(safeFilename)}"`,
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache',
                'Expires': '0',
            },
        });

    } catch (error) {
        console.error('❌ ERRO:', error);
        return NextResponse.json(
            { 
                message: 'Erro ao processar arquivo.',
                error: error instanceof Error ? error.message : 'Erro desconhecido'
            },
            { status: 500 }
        );
    }
}