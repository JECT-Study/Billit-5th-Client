import Image from 'next/image';

import { LandingDecorations } from '@/components/landing/LandingDecorations';
import { LandingFooter } from '@/components/landing/LandingFooter';
import { StoreButtons } from '@/components/StoreButtons';
import { getStoreUrls } from '@/lib/storeUrls';

import styles from './page.module.css';

export default async function Home() {
  const { appStoreUrl, playStoreUrl } = await getStoreUrls();

  return (
    <div className={styles.screen}>
      <main className={styles.page}>
        <div aria-hidden className={styles.background} />

        <div className={styles.inner}>
          <LandingDecorations layout="desktop" />

          <section className={styles.hero}>
            <Image
              src="/landing/logo.svg"
              alt="Billit"
              width={199}
              height={54}
              preload
              className={styles.logo}
            />
            <h1 className={`text-billit-gradient ${styles.title}`}>
              해외여행 정산을
              <br />
              쉽고 간편하게
            </h1>
            <div className={styles.badges}>
              <StoreButtons
                appStoreUrl={appStoreUrl}
                playStoreUrl={playStoreUrl}
              />
            </div>
          </section>

          <div className={styles.phoneArea}>
            <div className={styles.phoneBox}>
              <LandingDecorations layout="tablet" />
              <Image
                src="/landing/phone.webp"
                alt="Billit 앱의 여행 관리 홈 화면"
                width={840}
                height={1819}
                preload
                className={styles.phone}
              />
            </div>
          </div>
        </div>
      </main>

      <LandingFooter />
    </div>
  );
}
