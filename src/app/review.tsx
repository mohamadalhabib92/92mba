import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { BackButton, Choice, PageTitle } from '../components/learnChrome';
import { haptic } from '../components/haptics';
import { Body, Button, Card, H2, Muted, Screen } from '../components/ui';
import { gradeCard } from '../learn/actions';
import { modules } from '../learn/content/catalog';
import { learnText } from '../learn/copy';
import { pick } from '../learn/l10n';
import type { Grade } from '../learn/srs';
import { dailyReviewIds, finishCard, highlightCardIds, openReviewSession, type ReviewSession } from '../learn/highlights';
import { useI18n } from '../lib/i18n';
import { appStore } from '../lib/store';

export default function ReviewScreen() {
  const { lang, dir } = useI18n();
  const study = appStore.useStore().study;
  const [session, setSession] = useState<ReviewSession>(() => openReviewSession(dailyReviewIds(modules, study, Date.now())));
  const fromHighlight = useMemo(() => highlightCardIds(study), [study]);
  const [shown, setShown] = useState(false);
  const t = (key: Parameters<typeof learnText>[1], vars?: Record<string, string | number>) => learnText(lang, key, vars);
  const cardId = session.ids[0];
  const calm = session.opened > 0 && session.ids.length === 0;
  const content = modules.flatMap((mod) => mod.cards).find((card) => card.id === cardId);
  const user = study.userCards.find((card) => card.id === cardId);
  const front = content ? pick(content.front, lang) : user?.front ?? '';
  const back = content ? pick(content.back, lang) : user?.back ?? '';
  const answer = (grade: Grade) => {
    if (!cardId) return;
    gradeCard(cardId, grade);
    setSession((current) => finishCard(current, cardId));
    void haptic(grade === 'again' ? 'warn' : 'success');
    setShown(false);
  };
  return (
    <Screen dir={dir}>
      <BackButton />
      <PageTitle
        title={t('reviewNow')}
        text={calm ? t('sessionCalm') : session.ids.length ? t('dueSome', { n: session.ids.length }) : t('dueNone')}
      />
      {calm ? (
        <Card>
          <Body>{t('sessionDone')}</Body>
          <Muted>{t('sessionCalm')}</Muted>
        </Card>
      ) : !cardId ? (
        <Card>
          <Body>{t('dueNone')}</Body>
        </Card>
      ) : (
        <Card>
          <Muted>
            {session.opened - session.ids.length + 1} / {session.opened}
          </Muted>
          {cardId && fromHighlight.has(cardId) ? <Muted>{t('fromHighlight')}</Muted> : null}
          <H2>{front}</H2>
          {shown ? <Body>{back}</Body> : <Button label={t('show')} onPress={() => setShown(true)} />}
          {shown ? (
            <View style={{ gap: 8 }}>
              {(['again', 'hard', 'good', 'easy'] as Grade[]).map((grade) => (
                <Choice key={grade} label={t(grade)} onPress={() => answer(grade)} />
              ))}
            </View>
          ) : null}
        </Card>
      )}
    </Screen>
  );
}
