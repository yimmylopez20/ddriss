'use client';

import GithubIcon from '@core/components/icons/github';
import LinkedInSquareIcon from '@core/components/icons/linkedin-square';
import { Avatar, Badge, Button, Text, Title } from 'rizzui';
import { motion } from 'framer-motion';

type Author = {
  name: string;
  role: string;
  bio: string;
  github?: string;
  linkedin?: string;
  initials?: string;
};

const AUTHORS: Author[] = [
  {
    name: 'Constanza Cifuentes',
    role: 'Full-Stack Developer',
    bio: 'Especializada en el diseño de bases de datos y soluciones complejas con procesos transaccionales.',
    github: 'https://github.com/ConstanzaCif',
    linkedin: 'https://www.linkedin.com/in/constanza-cifuentes-835639334/',
    initials: 'C',
  },
  {
    name: 'Sebastian Rocop',
    role: 'DevOps',
    bio: 'Full-Stack con enfoque en seguridad e infraestructura, asegurando entornos eficientes y seguros. ',
    github: 'https://github.com/sebas413pa',
    linkedin: 'https://www.linkedin.com/in/sebastian-rocop-249212380/',
    initials: 'S',
  },
  {
    name: 'José López',
    role: 'Full-Stack Developer',
    bio: 'Especializado en creación de interfaces atractivas y funcionales, integrando diseño con desarrollo.',
    github: 'https://github.com/JoseLopez1923',
    linkedin: 'https://www.linkedin.com/in/jose-miguel-l%C3%B3pez-fuentes-b60428395/',
    initials: 'J',
  }
];

export default function AuthorsSection() {

  const containerVariants = {
    hidden: { opacity: 0, y: 8 },
    show: {
      opacity: 1,
      y: 0,
      transition: { staggerChildren: 0.12, delayChildren: 0.15 },
    },
  } as const;

  const itemVariants = {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' } },
  } as const;

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#0f172a] via-[#1e293b] to-[#0f172a] min-h-full py-4 px-4">
      {/* Fondo decorativo extendido */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(29,78,216,0.2),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_70%,rgba(56,189,248,0.15),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.08),transparent_80%)]" />

      <motion.div
        className="relative z-10 mx-auto max-w-4xl"
        initial="hidden"
        animate="show"
        variants={containerVariants}
      >
        
        {/* Espacio para imagen */}
        <motion.div className="mb-6 flex justify-center" variants={itemVariants}>
          <div className="w-full max-w-2xl flex items-center justify-center">
            <img
              src="/meso/meso_blanco_horizontal.png"
              alt="Meso Logo"
              className="w-auto h-40 object-contain"
            />
          </div>
        </motion.div>

        {/* Tres cajas verticales, cada una con su propio carrusel autoplaying */}
        <div className="flex flex-col items-center gap-3">
          {AUTHORS.map((author) => {
            // Triplicamos este autor para loop continuo sin cortes
            const LOOP_AUTHOR = [author, author, author];
            return (
              <motion.div key={author.name} className="w-full max-w-lg" variants={itemVariants}>
                <div className="relative overflow-hidden rounded-xl">
                  <motion.div
                    className="flex"
                    animate={{ x: ['0%', '-66.666%'] }}
                    transition={{ 
                      duration: 7, 
                      ease: 'linear', 
                      repeat: Infinity,
                      repeatType: 'loop'
                    }}
                  >
                    {LOOP_AUTHOR.map((a, index) => (
                      <div key={`${a.name}-${index}`} className="min-w-full flex-shrink-0 px-2">
                        <div className="rounded-xl border border-slate-700/50 bg-slate-800/60 p-4 shadow-lg backdrop-blur-md transition-all hover:shadow-xl hover:border-slate-500/70">
                          <div className="flex items-center gap-4">
                            {/* Avatar a la izquierda */}
                            <Avatar
                              name={a.initials ?? a.name}
                              className="h-16 w-16 text-lg font-semibold shadow-md ring-2 ring-slate-600 flex-shrink-0"
                            />
                            
                            {/* Contenido principal */}
                            <div className="flex-1 text-left min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="text-base font-semibold text-white truncate">{a.name}</h3>
                                <Badge
                                  color="primary"
                                  className="text-[10px] px-2 py-0.5 bg-blue-900/50 text-blue-300 border border-blue-700/50 flex-shrink-0"
                                >
                                  {a.role}
                                </Badge>
                              </div>
                              <Text className="text-xs text-slate-300/90 line-clamp-2 mb-2">{a.bio}</Text>

                              {/* Social icons inline */}
                              <div className="flex items-center gap-3">
                                {a.github && (
                                  <a
                                    href={a.github}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label={`${a.name} GitHub`}
                                    className="transition-transform hover:scale-110"
                                  >
                                    <GithubIcon className="h-4 w-4 text-slate-400 hover:text-blue-400" />
                                  </a>
                                )}
                                {a.linkedin && (
                                  <a
                                    href={a.linkedin}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label={`${a.name} LinkedIn`}
                                    className="transition-transform hover:scale-110"
                                  >
                                    <LinkedInSquareIcon className="h-4 w-4 text-blue-400 hover:text-blue-300" />
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </motion.div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Pie de contribución - más compacto */}
        <motion.div variants={itemVariants} className="mt-4 pt-3 border-t border-slate-700/40">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="text-center sm:text-left">
              <Text className="text-xs font-semibold text-white">BODEGAS DDRISS - 2025</Text>
              <Text className="text-[10px] text-slate-400">
                413
              </Text>
            </div>

          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}