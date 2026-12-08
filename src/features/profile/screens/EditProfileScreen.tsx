import { StyleSheet, View } from 'react-native';

import { FileText, Mail, Phone, Save, User } from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import {
  AppBackButton,
  AppButton,
  AppDialog,
  AppFormInput,
  AppScreen,
  AppText,
} from '@/shared/components';

import ContactAction from '../components/ContactAction';
import EditSection from '../components/EditSection';
import OtpSheet from '../components/OtpSheet';
import SaveStatus from '../components/SaveStatus';

import { space } from '@/shared/theme';

import { riseIn } from '@/shared/utils/motion';

import { EDIT_COPY, PROFILE_HREF } from '../constants/profile.constants';
import { useEditProfile } from '../hooks/useEditProfile';

// Edit Profile (BLUEPRINT E2): name, contact and GSTIN in three cards. A changed phone needs
// its OTP before Save turns on; leaving with edits asks first.
const EditProfileScreen = () => {
  const edit = useEditProfile();

  return (
    <>
      <AppScreen
        scroll
        wash
        contentStyle={styles.content}
        footer={
          <View style={styles.footer}>
            <SaveStatus saveError={edit.saveError} blocker={edit.blocker} onRetry={edit.submit} />
            <AppButton
              label={EDIT_COPY.save}
              icon={Save}
              onPress={edit.submit}
              loading={edit.saving}
              disabled={!edit.canSave}
            />
          </View>
        }
      >
        <Animated.View entering={riseIn(0)} style={styles.header}>
          <View style={styles.row}>
            <AppBackButton fallbackHref={PROFILE_HREF.tab} />
          </View>
          <View style={styles.titles}>
            <AppText variant="title2" accessibilityRole="header">
              {EDIT_COPY.title}
            </AppText>
            <AppText variant="caption" tone="secondary">
              {EDIT_COPY.subtitle}
            </AppText>
          </View>
        </Animated.View>

        <EditSection title={EDIT_COPY.personal} step={1}>
          <AppFormInput
            control={edit.control}
            name="firstName"
            label={EDIT_COPY.firstName}
            placeholder={EDIT_COPY.firstNamePlaceholder}
            icon={User}
            autoComplete="given-name"
            textContentType="givenName"
            returnKeyType="next"
          />
          <AppFormInput
            control={edit.control}
            name="lastName"
            label={EDIT_COPY.lastName}
            placeholder={EDIT_COPY.lastNamePlaceholder}
            icon={User}
            autoComplete="family-name"
            textContentType="familyName"
            returnKeyType="next"
          />
        </EditSection>

        <EditSection title={EDIT_COPY.contact} step={2}>
          <AppFormInput
            control={edit.control}
            name="email"
            label={EDIT_COPY.email}
            placeholder={EDIT_COPY.emailPlaceholder}
            icon={Mail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            trailing={
              <ContactAction
                status={edit.emailStatus}
                label={EDIT_COPY.email}
                onVerify={edit.verifyEmail}
              />
            }
          />
          <AppFormInput
            control={edit.control}
            name="phone"
            label={edit.phoneLabel}
            placeholder={EDIT_COPY.phonePlaceholder}
            icon={Phone}
            prefix={edit.phonePrefix}
            keyboardType="number-pad"
            maxLength={edit.phoneLength}
            autoComplete="tel"
            textContentType="telephoneNumber"
            trailing={
              <ContactAction
                status={edit.phoneStatus}
                label={EDIT_COPY.phone}
                onVerify={edit.verifyPhone}
              />
            }
          />
        </EditSection>

        <EditSection title={EDIT_COPY.business} step={3}>
          <AppFormInput
            control={edit.control}
            name="gst"
            label={EDIT_COPY.gst}
            placeholder={EDIT_COPY.gstPlaceholder}
            icon={FileText}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={15}
          />
        </EditSection>
      </AppScreen>

      <OtpSheet
        open={edit.otp.visible}
        kind={edit.otp.kind}
        label={edit.otp.label}
        code={edit.otp.code}
        wrong={edit.otp.wrong}
        verifying={edit.otp.verifying}
        remaining={edit.otp.remaining}
        sending={edit.otp.sending}
        onChange={edit.otp.change}
        onSubmit={edit.otp.submit}
        onResend={edit.otp.resend}
        onClose={edit.otp.close}
      />

      <AppDialog
        open={edit.leaveOpen}
        title={EDIT_COPY.discardTitle}
        message={EDIT_COPY.discardBody}
        confirmLabel={EDIT_COPY.discard}
        cancelLabel={EDIT_COPY.keepEditing}
        onConfirm={edit.discard}
        onCancel={edit.keepEditing}
        destructive
      />
    </>
  );
};

export default EditProfileScreen;

const styles = StyleSheet.create({
  content: { gap: space[5], paddingTop: space[2] },
  footer: { gap: space[2] },
  header: { gap: space[4] },
  row: { flexDirection: 'row', alignItems: 'center' },
  titles: { gap: space[1] / 2 },
});
