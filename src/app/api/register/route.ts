import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

interface RegisterRequestData {
  usuario: string;
  senha: string;
}

export async function POST(request: Request) {
  try {
    const { usuario, senha } = (await request.json()) as RegisterRequestData;

    if (!usuario || !senha) {
      return NextResponse.json(
        { message: 'Usuário e senha são obrigatórios.' },
        { status: 400 }
      );
    }
    
    
    const senhaHash = await bcrypt.hash(senha, 10);
    
    const email = `${usuario.toLowerCase()}@sistema.com`;

    const newUser = await prisma.user.create({
      data: {
        usuario,
        senhaHash,
        email, 
      },
      select: {
          id: true,
          usuario: true,
      }
    });

    return NextResponse.json(
      { message: 'Cadastro realizado com sucesso!', user: newUser.usuario },
      { status: 201 }
    );

  } catch (error: any) {
    if (error.code === 'P2002') { 
        
        return NextResponse.json(
            { message: 'Erro: Nome de usuário já está em uso.' },
            { status: 409 }
        );
    }

    console.error('Erro no cadastro:', error);
    return NextResponse.json(
      { message: 'Erro interno do servidor ao tentar cadastrar.' },
      { status: 500 }
    );
  }
}
