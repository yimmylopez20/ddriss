import SignInForm from '@/app/signin/sign-in-form';
import AuthWrapperOne from '@/app/shared/auth-layout/auth-wrapper-one';
import Image from 'next/image';
import UnderlineShape from '@core/components/shape/underline';
import { metaObject } from '@/config/site.config';
import loginImage from '@public/imagen_signin.jpg';

export const metadata = {
  ...metaObject('DDRISS'),
};

export default function SignIn() {
  return (
    <AuthWrapperOne
      title={
        <>
          Bienvenido!{' '}
          <span className="relative inline-block">
            Inicie sesión
            <UnderlineShape className="absolute -bottom-2 start-0 h-2.5 w-24 text-blue md:w-28 xl:-bottom-1.5 xl:w-36" />
          </span>{' '}
          para continuar.
        </>
      }
      isSocialLoginActive={true}
      pageImage={
        <div className="relative mx-auto aspect-[4/3.37] w-[500px] xl:w-[620px] 2xl:w-[820px] overflow-hidden rounded-2xl shadow-xl">
          <Image
            src={loginImage}
            alt="Sign In Thumbnail"
            fill
            priority
            sizes="(max-width: 768px) 100vw"
            className="object-cover transition-transform duration-700 hover:scale-105"
          />
        </div>
      }
    >
      <SignInForm />
      
    </AuthWrapperOne>
  );
}
