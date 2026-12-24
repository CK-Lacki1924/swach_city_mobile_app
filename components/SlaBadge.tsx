import { StyleSheet, Text, View } from 'react-native';
import { AlarmClock, CheckCircle2, Clock, TimerOff } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Colors, Fonts } from '../theme';
import { roughDuration, slaState, SlaFields, useNow } from '../lib/sla';

const LOOK = {
  overdue: { Icon: AlarmClock, color: Colors.critical, bg: Colors.criticalBg },
  due_soon: { Icon: Clock, color: Colors.high, bg: Colors.highBg },
  on_time: { Icon: Clock, color: Colors.textSecondary, bg: Colors.surface3 },
  met: { Icon: CheckCircle2, color: Colors.low, bg: Colors.lowBg },
  missed: { Icon: TimerOff, color: Colors.textSecondary, bg: Colors.surface3 },
} as const;

/**
 * Whether a complaint is within its time to be resolved. By default only what needs attention
 * (overdue, due soon); `all` also shows on time and, for finished jobs, on time or late.
 */
export default function SlaBadge({
  complaint,
  all = false,
}: {
  complaint: SlaFields & { resolvedAt?: string | null };
  all?: boolean;
}) {
  const { t } = useTranslation('common');
  const now = useNow();
  const state = slaState(complaint, now);
  if (!state || (!all && state !== 'overdue' && state !== 'due_soon')) return null;
  const due = complaint.dueAt ? new Date(complaint.dueAt).getTime() : now;
  const time = (ms: number) => {
    const { unit, count } = roughDuration(ms);
    return t(`sla.units.${unit}`, { count });
  };
  const text = {
    overdue: t('sla.overdueBy', { time: time(now - due) }),
    due_soon: t('sla.dueIn', { time: time(due - now) }),
    on_time: t('sla.dueIn', { time: time(due - now) }),
    met: t('sla.met'),
    missed: t('sla.missed', { time: complaint.resolvedAt ? time(new Date(complaint.resolvedAt).getTime() - due) : '' }),
  }[state];
  const { Icon, color, bg } = LOOK[state];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]} testID={`sla-${state}`}>
      <Icon size={12} color={color} />
      <Text style={[styles.text, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  text: { fontFamily: Fonts.bodySemiBold, fontSize: 12 },
});
