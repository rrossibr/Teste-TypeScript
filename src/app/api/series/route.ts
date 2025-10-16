import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma'; 

export async function POST(request: Request) { 
    try {
        const { nomeDaSerie } = (await request.json());

        if (!nomeDaSerie || nomeDaSerie.trim().length === 0) {
            return NextResponse.json(
                { message: 'O nome da série é obrigatório.' },
                { status: 400 } 
            );
        }

        const trimmedNome = nomeDaSerie.trim();

    
        const novaSerie = await prisma.serie.create({
            data: {
                nomeDaSerie: trimmedNome,
            },
        });

        return NextResponse.json(
            { message: 'Série criada com sucesso!', serie: novaSerie },
            { status: 201 } 
        );

    } catch (error: any) { 
        if (error.code === 'P2002') {
            
            return NextResponse.json(
                { message: 'Esta série já está cadastrada.' },
                { status: 409 } 
            );
        }
        console.error('Erro ao criar série:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao tentar criar a série.' },
            { status: 500 } 
        );
    }
}


export async function GET() {
    try {
        
        const series = await prisma.serie.findMany({
            orderBy: {
                nomeDaSerie: 'asc',
            },
        
            include: {
                _count: {
                    select: { alunos: true },
                },
            },
        });

        
        const seriesData = series.map(serie => ({
            id: serie.id,
            nomeDaSerie: serie.nomeDaSerie,
            totalAlunos: serie._count.alunos,
            createdAt: serie.createdAt,
            updatedAt: serie.updatedAt,
        }));

        return NextResponse.json(
            { series: seriesData, count: series.length },
            { status: 200 } 
        );

    } catch (error: any) { 
        console.error('Erro ao buscar séries:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao listar séries.' },
            { status: 500 } 
        );
    }
}


export async function PUT(request: Request) { 
    try {
        const { searchParams } = new URL(request.url);
        const idParam = searchParams.get('id');

        if (!idParam) {
            return NextResponse.json({ message: "ID da série é obrigatório para atualização." }, { status: 400 });
        }
        
        const id = parseInt(idParam);
        const { nomeDaSerie } = (await request.json());

        if (!nomeDaSerie || nomeDaSerie.trim().length === 0) {
            return NextResponse.json({ message: "Novo nome da série é obrigatório." }, { status: 400 });
        }

        
        const serieAtualizada = await prisma.serie.update({
            where: { id: id },
            data: {
                nomeDaSerie: nomeDaSerie.trim(),
            },
        });

        return NextResponse.json(
            { message: "Série atualizada com sucesso!", serie: serieAtualizada }, 
            { status: 200 } 
        );

    } catch (error: any) { 
        if (error.code === 'P2025') {
            
            return NextResponse.json({ message: "Série não encontrada para o ID fornecido." }, { status: 404 });
        }
        if (error.code === 'P2002') {
             
            return NextResponse.json({ message: 'O novo nome da série já está em uso.' }, { status: 409 }); 
        }
        console.error("Erro ao atualizar série:", error);
        return NextResponse.json({ message: "Falha ao atualizar a série." }, { status: 500 });
    }
}


export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const idParam = searchParams.get('id');

        if (!idParam) {
            return NextResponse.json({ message: "ID da série é obrigatório para exclusão." }, { status: 400 });
        }

        const serieId = parseInt(idParam);

        
        const alunosCount = await prisma.aluno.count({
            where: { serieId: serieId },
        });

        if (alunosCount > 0) {
            return NextResponse.json({ 
                message: `Não é possível excluir esta série (ID: ${serieId}) pois ela possui ${alunosCount} aluno(s) associado(s). Remova ou reassocie os alunos primeiro.` 
            }, { status: 409 }); 
        }
        
        
        await prisma.planodeAula.deleteMany({
            where: { serieId: serieId },
        });
        
        await prisma.avaliacaoFinal.deleteMany({
            where: { serieId: serieId },
        });

        const serieExcluida = await prisma.serie.delete({
            where: { id: serieId },
        });

        return NextResponse.json({ 
            message: `Série '${serieExcluida.nomeDaSerie}' excluída com sucesso.` 
        }, { status: 200 }); 

    } catch (error: any) { 
        if (error.code === 'P2025') {
            return NextResponse.json({ message: "Série não encontrada." }, { status: 404 });
        }
        console.error("Erro ao excluir série:", error);
        return NextResponse.json({ message: "Falha ao excluir a série." }, { status: 500 });
    }
}
