// src/types/custom-types.d.ts

// Declarações para Módulos CSS
declare module '*.css' {
  const content: { [className: string]: string };
  export default content;
}

declare module '*.scss' {
  const content: { [className: string]: string };
  export default content;
}

// Declarações para Arquivos de Imagem (opcional, mas recomendado)
declare module '*.png' {
  const value: any;
  export default value;
}

declare module '*.svg' {
  const value: any;
  export default value;
}