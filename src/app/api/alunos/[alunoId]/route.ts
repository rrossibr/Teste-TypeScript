import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Aluno } from '@prisma/client'; 


interface RouteParams {
    alunoId: string;
}


interface RouteContext {
    params: RouteParams;
}


type ValidationResult = { 
    alunoId: number; 
    aluno: Aluno 
} | { 
    error: string; 
    status: number 
};


async function getValidatedAlunoId(params: RouteParams): Promise<ValidationResult> {
    const alunoId = parseInt(params.alunoId);

    if (isNaN(alunoId)) {
        return { error: 'ID do aluno inválido.', status: 400 };
    }

    const aluno = await prisma.aluno.findUnique({
        where: { id: alunoId },
    });

    if (!aluno) {
        return { error: 'Aluno não encontrado.', status: 404 };
    }

    return { alunoId, aluno };
}


export async function GET(request: Request, { params }: RouteContext) {
    
    const validation = await getValidatedAlunoId(params);
    
   
    if ('error' in validation) {
        return NextResponse.json({ message: validation.error }, { status: validation.status });
    }
    
    return NextResponse.json(
        { aluno: validation.aluno },
        { status: 200 }
    );
}


export async function PATCH(request: Request, { params }: RouteContext) {
    const validation = await getValidatedAlunoId(params);
    
    if ('error' in validation) {
        return NextResponse.json({ message: validation.error }, { status: validation.status });
    }
    
    
    const { alunoId } = validation;
    
    try {
        const dataToUpdate = await request.json();

        const updatedAluno = await prisma.aluno.update({
            where: { id: alunoId },
            data: dataToUpdate,
        });

        return NextResponse.json(
            { message: 'Aluno atualizado com sucesso!', aluno: updatedAluno },
            { status: 200 }
        );
    } catch (error) {
        console.error('Erro ao atualizar aluno:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao atualizar o aluno.' },
            { status: 500 }
        );
    }
}


export async function DELETE(request: Request, { params }: RouteContext) {
    const validation = await getValidatedAlunoId(params);
    
    if ('error' in validation) {
        return NextResponse.json({ message: validation.error }, { status: validation.status });
    }
    
    const { alunoId } = validation;

    try {
        await prisma.aluno.delete({
            where: { id: alunoId },
        });

        return NextResponse.json(
            { message: 'Aluno removido com sucesso.' },
            { status: 200 }
        );
    } catch (error) {
        console.error('Erro ao deletar aluno:', error);
        return NextResponse.json(
            { message: 'Erro interno do servidor ao remover o aluno.' },
            { status: 500 }
        );
    }
}
