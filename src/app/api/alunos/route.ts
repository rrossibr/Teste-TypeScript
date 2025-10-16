import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

interface AlunoCreationData {
    nomeAluno: string;
    idadeAluno: number;
    nomeDaSerie: string; 
}


interface AlunoUpdateData {
    id: number; 
    nomeAluno: string;
    idadeAluno: number;
    nomeDaSerie: string; 
}



export async function POST(request: Request) {
    try {
        const { nomeAluno, idadeAluno, nomeDaSerie } = (await request.json()) as AlunoCreationData;
        
        const trimmedNomeSerie = nomeDaSerie ? nomeDaSerie.trim() : '';

        
        if (!nomeAluno || !idadeAluno || !trimmedNomeSerie) {
            return NextResponse.json(
                { message: 'Nome do Aluno, Idade e Nome da Série são obrigatórios.' },
                { status: 400 }
            );
        }
        
        if (idadeAluno < 1 || idadeAluno > 99) {
            return NextResponse.json(
                { message: 'Idade do aluno deve ser entre 1 e 99.' },
                { status: 400 }
            );
        }
        
        
        const serieExistenteOuNova = await prisma.serie.upsert({
            where: { nomeDaSerie: trimmedNomeSerie },
            update: {}, 
            create: {
                nomeDaSerie: trimmedNomeSerie,
            },
            include: {
                _count: {
                    select: { alunos: true },
                },
            },
        });
        
        const serieId = serieExistenteOuNova.id;

      
        const alunoCount = serieExistenteOuNova._count.alunos;
        if (alunoCount >= 30) {
            return NextResponse.json(
                { message: `Limite de 30 alunos atingido para a série "${serieExistenteOuNova.nomeDaSerie}".` },
                { status: 403 } 
            );
        }

        const novoAluno = await prisma.aluno.create({
            data: {
                nomeAluno,
                idadeAluno,
                serieId,
            },
        });

        return NextResponse.json(
            { 
                message: `Aluno cadastrado com sucesso!`, 
                aluno: { ...novoAluno, nomeDaSerie: serieExistenteOuNova.nomeDaSerie } 
            },
            { status: 201 }
        );

    } catch (error) {
        console.error('Erro ao cadastrar aluno:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao tentar cadastrar o aluno.' },
            { status: 500 }
        );
    }
}



export async function PUT(request: Request) {
    try {
        const { id, nomeAluno, idadeAluno, nomeDaSerie } = (await request.json()) as AlunoUpdateData;
        
        const trimmedNomeSerie = nomeDaSerie ? nomeDaSerie.trim() : '';

        if (!id || typeof id !== 'number' || id <= 0 || !nomeAluno || !idadeAluno || !trimmedNomeSerie) {
            return NextResponse.json(
                { message: 'ID do aluno, Nome, Idade e Nome da Série são obrigatórios para a edição.' },
                { status: 400 }
            );
        }
        
        
        const serieExistenteOuNova = await prisma.serie.upsert({
            where: { nomeDaSerie: trimmedNomeSerie },
            update: {}, 
            create: { nomeDaSerie: trimmedNomeSerie },
            include: {
                _count: { select: { alunos: true } },
            },
        });
        
        const novoSerieId = serieExistenteOuNova.id;

        
        const alunoOriginal = await prisma.aluno.findUnique({ 
            where: { id },
            select: { serieId: true } 
        });

        if (!alunoOriginal) {
            return NextResponse.json({ message: "Aluno não encontrado para edição." }, { status: 404 });
        }

        const alunoCountNaNovaSerie = serieExistenteOuNova._count.alunos;
        
        
        if (alunoCountNaNovaSerie >= 30 && alunoOriginal.serieId !== novoSerieId) {
             return NextResponse.json(
                { message: `Limite de 30 alunos atingido para a série "${serieExistenteOuNova.nomeDaSerie}". O aluno não pode ser movido.` },
                { status: 403 } 
            );
        }

        
        const alunoAtualizado = await prisma.aluno.update({
            where: { id },
            data: {
                nomeAluno: nomeAluno.trim(),
                idadeAluno: Number(idadeAluno),
                serieId: novoSerieId,
            },
        });

        return NextResponse.json(
            { 
                message: 'Aluno atualizado com sucesso!', 
                aluno: { ...alunoAtualizado, nomeDaSerie: serieExistenteOuNova.nomeDaSerie } 
            },
            { status: 200 }
        );

    } catch (error: any) {
        if (error.code === 'P2025') {
            return NextResponse.json({ message: "Aluno não encontrado para o ID fornecido." }, { status: 404 });
        }
        console.error('Erro ao atualizar aluno:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao tentar atualizar o aluno.' },
            { status: 500 }
        );
    }
}




export async function GET() {
    try {
        const alunos = await prisma.aluno.findMany({
            orderBy: {
                nomeAluno: 'asc',
            },
            include: {
                serie: {
                    select: {
                        nomeDaSerie: true,
                    }
                },
            },
        });
        
        const formattedAlunos = alunos.map(aluno => ({
            ...aluno,
            nomeDaSerie: aluno.serie.nomeDaSerie,
            serie: undefined, 
        }));

        return NextResponse.json(
            { alunos: formattedAlunos, count: formattedAlunos.length },
            { status: 200 }
        );

    } catch (error) {
        console.error('Erro ao buscar alunos:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao listar alunos.' },
            { status: 500 }
        );
    }
}