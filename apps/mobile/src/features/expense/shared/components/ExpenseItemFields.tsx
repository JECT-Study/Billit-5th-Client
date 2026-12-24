import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type RefObject,
} from 'react';
import {
  findNodeHandle,
  Keyboard,
  Platform,
  Pressable,
  type ScrollView,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  LinearTransition,
} from 'react-native-reanimated';

import { ExpenseParticipantChips } from '@/features/expense/shared/components/ExpenseParticipantChips';
import {
  EXPENSE_ITEM_NAME_MAX_LENGTH,
  getMissingExpenseItemFields,
  validateExpenseItem,
  type ExpenseItemInput,
} from '@/features/expense/shared/expenseItemValidation';
import {
  formatMoneyInput,
  isDecimalPointPending,
  unformatMoneyInput,
} from '@/features/expense/shared/moneyInput';
import type { Participant } from '@/features/trip/tripDetailSchema';
import type { Currency } from '@/shared/currency';
import ExpenseItemRemoveIcon from '@/assets/images/expense/item-remove.svg';
import { TriangleDownFillIcon } from '@/shared/ui/icons';
import { EXPENSE_INPUT_TEXT_STYLE } from '@/features/expense/shared/components/expenseInputStyle';
import { NumericKeyboardAccessory } from '@/features/expense/shared/components/NumericKeyboardAccessory';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

const ITEM_LAYOUT_TRANSITION = LinearTransition.duration(300).easing(
  Easing.inOut(Easing.cubic),
);
const ITEM_ENTER_TRANSITION = FadeIn.duration(200);
const ITEM_EXIT_TRANSITION = FadeOut.duration(150);

type Props = {
  items: ExpenseItemInput[];
  participants: Participant[];
  currency: Currency | undefined;
  getName: (participant: Participant) => string;
  onChange: (id: string, values: Partial<ExpenseItemInput>) => void;
  onRemove: (id: string) => void;
  onAdd: () => void;
  onSelect: (id: string) => void;
  isParticipantSheetOpen: boolean;
  showRequiredErrors?: boolean;
  scrollRef?: RefObject<ScrollView | null>;
  onErrorFieldRef?: (key: string, view: View | null) => void;
};

// 입력 중이거나 값이 있으면 밑줄을 진하게, 에러면 빨갛게 표시한다.
function getUnderlineColor(isError: boolean, isActive: boolean) {
  if (isError) return COLORS['red-alert-dark'];
  return isActive ? COLORS['gray-6'] : COLORS['gray-3'];
}

// 포커스가 없을 때는 말줄임 텍스트를 위에 겹쳐 보여주고 입력란 글자는 숨긴다.
// iOS는 투명도가 0인 뷰를 터치하지 못하고, 안드로이드는 글자색 transparent가 적용되지 않아
// 플랫폼마다 숨기는 방법을 다르게 둔다.
const HIDDEN_NAME_INPUT_STYLE =
  Platform.OS === 'android' ? { opacity: 0 } : { color: 'transparent' };

export function ExpenseItemFields({
  items,
  participants,
  currency,
  getName,
  onChange,
  onRemove,
  onAdd: handleAdd,
  onSelect,
  isParticipantSheetOpen,
  showRequiredErrors = false,
  scrollRef,
  onErrorFieldRef,
}: Props) {
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null);
  const keyboardAccessoryId = useId();
  const [focusedNameId, setFocusedNameId] = useState<string | null>(null);
  const [focusedNumberField, setFocusedNumberField] = useState<string | null>(
    null,
  );
  const [lengthErrorItemId, setLengthErrorItemId] = useState<string | null>(
    null,
  );
  const [addAttemptedItemIds, setAddAttemptedItemIds] = useState<string[]>([]);
  const collapseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openingParticipants = useRef(false);
  const wasParticipantSheetOpen = useRef(false);
  const amountInputs = useRef<Record<string, TextInput | null>>({});
  const nameInputs = useRef<Record<string, TextInput | null>>({});
  const shouldFocusAddedItem = useRef(false);
  const addedItemToScroll = useRef<string | null>(null);
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastItemId = items.at(-1)?.id;
  const canAddItem = items.every(
    (item) => validateExpenseItem(item, currency).isValid,
  );

  useEffect(() => {
    if (!shouldFocusAddedItem.current || !lastItemId) return;
    shouldFocusAddedItem.current = false;
    addedItemToScroll.current = lastItemId;
    nameInputs.current[lastItemId]?.focus();
  }, [lastItemId]);

  const scrollAddedItem = useCallback(() => {
    if (!addedItemToScroll.current) return;
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => {
      const id = addedItemToScroll.current;
      if (!id) return;
      const input = nameInputs.current[id];
      const handle = input ? findNodeHandle(input) : null;
      if (handle != null)
        scrollRef?.current?.scrollResponderScrollNativeHandleToKeyboard(
          handle,
          120,
          true,
        );
      addedItemToScroll.current = null;
    }, 320);
  }, [scrollRef]);

  useEffect(() => {
    const subscription = Keyboard.addListener(
      'keyboardDidShow',
      scrollAddedItem,
    );
    return () => {
      subscription.remove();
      if (scrollTimer.current) clearTimeout(scrollTimer.current);
    };
  }, [scrollAddedItem]);

  function handlePressAdd() {
    if (!canAddItem) {
      setAddAttemptedItemIds(
        items
          .filter((item) => !validateExpenseItem(item, currency).isValid)
          .map((item) => item.id),
      );
      return;
    }
    setAddAttemptedItemIds([]);
    shouldFocusAddedItem.current = true;
    handleAdd();
  }

  useEffect(() => {
    if (wasParticipantSheetOpen.current && !isParticipantSheetOpen) {
      if (collapseTimer.current) clearTimeout(collapseTimer.current);
      openingParticipants.current = false;
    }
    wasParticipantSheetOpen.current = isParticipantSheetOpen;
  }, [isParticipantSheetOpen]);

  useEffect(
    () => () => {
      if (collapseTimer.current) clearTimeout(collapseTimer.current);
    },
    [],
  );

  function handleItemFocus(id: string) {
    if (collapseTimer.current) clearTimeout(collapseTimer.current);
    openingParticipants.current = false;
    setFocusedItemId(id);
  }

  function handleItemBlur(id: string) {
    if (collapseTimer.current) clearTimeout(collapseTimer.current);
    collapseTimer.current = setTimeout(() => {
      if (!openingParticipants.current) {
        setFocusedItemId((current) => (current === id ? null : current));
      }
    }, 150);
  }
  function handleNumericSubmit() {
    Keyboard.dismiss();
  }

  return (
    <View className="gap-6">
      {items.map((item) => {
        const itemValidation = validateExpenseItem(item, currency);
        const missing = getMissingExpenseItemFields(item);
        const shouldShowItemRequiredErrors =
          showRequiredErrors || addAttemptedItemIds.includes(item.id);
        const isParticipantError =
          shouldShowItemRequiredErrors && missing.participants;
        const isNameError =
          lengthErrorItemId === item.id ||
          (shouldShowItemRequiredErrors && missing.name) ||
          (item.name.length > 0 && !itemValidation.isNameValid);
        // 소수점까지만 입력한 금액은 제출 전까지 형식 오류로 보지 않는다.
        const isAmountTyping =
          !showRequiredErrors && isDecimalPointPending(item.amount);
        const isDiscountTyping =
          !showRequiredErrors && isDecimalPointPending(item.discount);
        const isAmountError =
          (shouldShowItemRequiredErrors && missing.amount) ||
          (Boolean(item.amount) &&
            !isAmountTyping &&
            itemValidation.amount === null);
        const isDiscountError =
          Boolean(item.discount) &&
          !isDiscountTyping &&
          (itemValidation.discount === null ||
            (itemValidation.amount !== null &&
              itemValidation.discount > itemValidation.amount));
        return (
          <Animated.View
            key={item.id}
            layout={ITEM_LAYOUT_TRANSITION}
            entering={ITEM_ENTER_TRANSITION}
            exiting={ITEM_EXIT_TRANSITION}
            className="rounded-12 gap-[22px] overflow-hidden px-12 py-16"
            style={{ backgroundColor: COLORS['light-gray'] }}
          >
            <View
              className="gap-14"
              ref={(view) => onErrorFieldRef?.(`${item.id}:name`, view)}
              collapsable={false}
            >
              <View className="flex-row items-center gap-12">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="품목 삭제"
                  onPress={() => onRemove(item.id)}
                >
                  <ExpenseItemRemoveIcon />
                </Pressable>
                <Text className="text-label-1 text-secondary font-medium">
                  품목명
                </Text>
              </View>
              <View
                className="border-gray-3 px-18 h-48 justify-center border-b"
                style={{
                  borderBottomColor: isNameError
                    ? COLORS['red-alert']
                    : focusedNameId === item.id || item.name
                      ? COLORS['gray-6']
                      : COLORS['gray-3'],
                }}
              >
                <TextInput
                  ref={(input) => {
                    nameInputs.current[item.id] = input;
                  }}
                  accessibilityLabel="품목명"
                  placeholder="품목명을 입력해주세요"
                  placeholderTextColor={COLORS['gray-5']}
                  value={item.name}
                  maxLength={Math.max(
                    EXPENSE_ITEM_NAME_MAX_LENGTH + 1,
                    item.name.length,
                  )}
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => amountInputs.current[item.id]?.focus()}
                  onFocus={() => {
                    handleItemFocus(item.id);
                    setFocusedNameId(item.id);
                    if (
                      addedItemToScroll.current === item.id &&
                      Keyboard.isVisible()
                    )
                      scrollAddedItem();
                  }}
                  onBlur={() => {
                    if (addedItemToScroll.current === item.id)
                      addedItemToScroll.current = null;
                    setFocusedNameId(null);
                    handleItemBlur(item.id);
                  }}
                  onChangeText={(name) => {
                    const isReducingLongName =
                      item.name.length > EXPENSE_ITEM_NAME_MAX_LENGTH &&
                      name.length < item.name.length;
                    setLengthErrorItemId(
                      name.length > EXPENSE_ITEM_NAME_MAX_LENGTH
                        ? item.id
                        : null,
                    );
                    if (
                      name.length > EXPENSE_ITEM_NAME_MAX_LENGTH &&
                      item.name.length >= EXPENSE_ITEM_NAME_MAX_LENGTH &&
                      !isReducingLongName
                    )
                      return;
                    onChange(item.id, {
                      name: isReducingLongName
                        ? name
                        : name.slice(0, EXPENSE_ITEM_NAME_MAX_LENGTH),
                    });
                  }}
                  className="font-medium"
                  style={[
                    EXPENSE_INPUT_TEXT_STYLE,
                    focusedNameId !== item.id && item.name
                      ? HIDDEN_NAME_INPUT_STYLE
                      : { color: COLORS['gray-8'] },
                  ]}
                />
                {focusedNameId !== item.id && item.name ? (
                  <Text
                    pointerEvents="none"
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    className="text-body-2 text-strong inset-x-18 absolute font-medium"
                  >
                    {item.name}
                  </Text>
                ) : null}
              </View>
              {isNameError && (!missing.name || showRequiredErrors) ? (
                <Text
                  accessibilityRole="alert"
                  className="text-caption-2 text-red-alert-dark"
                >
                  {lengthErrorItemId === item.id ||
                  item.name.length > EXPENSE_ITEM_NAME_MAX_LENGTH
                    ? `공백 포함 최대 ${EXPENSE_ITEM_NAME_MAX_LENGTH}자까지 입력해주세요.`
                    : '품목명을 입력해주세요.'}
                </Text>
              ) : null}
            </View>
            <View
              className="gap-14"
              ref={(view) => onErrorFieldRef?.(`${item.id}:amount`, view)}
              collapsable={false}
            >
              <Text className="text-label-1 text-secondary font-medium">
                금액
              </Text>
              <View
                className="px-18 h-48 justify-center border-b"
                style={{
                  borderBottomColor: getUnderlineColor(
                    isAmountError,
                    focusedNumberField === `${item.id}:amount` ||
                      Boolean(item.amount),
                  ),
                }}
              >
                <TextInput
                  ref={(input) => {
                    amountInputs.current[item.id] = input;
                  }}
                  accessibilityLabel="품목 금액"
                  placeholder="품목 금액을 입력해주세요"
                  placeholderTextColor={COLORS['gray-5']}
                  keyboardType="decimal-pad"
                  inputAccessoryViewID={`${keyboardAccessoryId}-${item.id}-amount`}
                  returnKeyType="done"
                  onSubmitEditing={handleNumericSubmit}
                  value={formatMoneyInput(item.amount)}
                  onFocus={() => {
                    handleItemFocus(item.id);
                    setFocusedNumberField(`${item.id}:amount`);
                  }}
                  onBlur={() => {
                    setFocusedNumberField(null);
                    handleItemBlur(item.id);
                  }}
                  onChangeText={(value) =>
                    onChange(item.id, { amount: unformatMoneyInput(value) })
                  }
                  className="text-strong font-medium"
                  style={EXPENSE_INPUT_TEXT_STYLE}
                />
                <NumericKeyboardAccessory
                  nativeID={`${keyboardAccessoryId}-${item.id}-amount`}
                />
              </View>
              {isAmountError && (!missing.amount || showRequiredErrors) ? (
                <Text
                  accessibilityRole="alert"
                  className="text-caption-2 text-red-alert-dark"
                >
                  {missing.amount
                    ? '품목 금액을 입력해주세요.'
                    : '통화 단위에 맞는 품목 금액을 입력해주세요.'}
                </Text>
              ) : null}
            </View>
            {focusedItemId === item.id ||
            item.name.length > 0 ||
            item.participantIds.length > 0 ||
            isParticipantError ? (
              <>
                <View
                  className="gap-14"
                  ref={(view) =>
                    onErrorFieldRef?.(`${item.id}:participants`, view)
                  }
                  collapsable={false}
                >
                  <Text className="text-label-1 text-secondary font-medium">
                    정산 대상자
                  </Text>
                  <View className="gap-8">
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="품목 정산 대상자 선택"
                      onPressIn={() => {
                        openingParticipants.current = true;
                        if (collapseTimer.current)
                          clearTimeout(collapseTimer.current);
                      }}
                      onPress={() => onSelect(item.id)}
                      className="px-18 h-48 flex-row items-center justify-between border-b"
                      style={{
                        borderBottomColor: getUnderlineColor(
                          isParticipantError,
                          item.participantIds.length > 0,
                        ),
                      }}
                    >
                      <Text
                        className={`text-body-2 ${isParticipantError ? 'text-red-alert-dark' : 'text-strong'}`}
                      >
                        선택
                      </Text>
                      <TriangleDownFillIcon
                        color={
                          isParticipantError
                            ? COLORS['red-alert-dark']
                            : COLORS['gray-6']
                        }
                      />
                    </Pressable>
                    {isParticipantError && showRequiredErrors ? (
                      <Text
                        accessibilityRole="alert"
                        className="text-caption-2 text-red-alert-dark"
                      >
                        정산 대상자를 선택해주세요.
                      </Text>
                    ) : null}
                    <ExpenseParticipantChips
                      participants={participants}
                      selectedIds={item.participantIds}
                      getName={getName}
                      tone="onCard"
                      animateChanges
                    />
                  </View>
                </View>
                <View
                  className="gap-14"
                  ref={(view) => onErrorFieldRef?.(`${item.id}:discount`, view)}
                  collapsable={false}
                >
                  <Text className="text-label-1 text-secondary font-medium">
                    품목 할인 (선택)
                  </Text>
                  <View
                    className="px-18 h-48 justify-center border-b"
                    style={{
                      borderBottomColor: getUnderlineColor(
                        isDiscountError,
                        focusedNumberField === `${item.id}:discount` ||
                          Boolean(item.discount),
                      ),
                    }}
                  >
                    <TextInput
                      accessibilityLabel="품목 할인"
                      placeholder="품목 할인금액을 입력해주세요"
                      placeholderTextColor={COLORS['gray-5']}
                      keyboardType="decimal-pad"
                      inputAccessoryViewID={`${keyboardAccessoryId}-${item.id}-discount`}
                      returnKeyType="done"
                      onSubmitEditing={handleNumericSubmit}
                      value={formatMoneyInput(item.discount)}
                      onFocus={() => {
                        handleItemFocus(item.id);
                        setFocusedNumberField(`${item.id}:discount`);
                      }}
                      onBlur={() => {
                        setFocusedNumberField(null);
                        handleItemBlur(item.id);
                      }}
                      onChangeText={(value) =>
                        onChange(item.id, {
                          discount: unformatMoneyInput(value),
                        })
                      }
                      className="text-strong font-medium"
                      style={EXPENSE_INPUT_TEXT_STYLE}
                    />
                    <NumericKeyboardAccessory
                      nativeID={`${keyboardAccessoryId}-${item.id}-discount`}
                    />
                  </View>
                  {isDiscountError ? (
                    <Text
                      accessibilityRole="alert"
                      className="text-caption-2 text-red-alert-dark"
                    >
                      {itemValidation.discount === null
                        ? '통화 단위에 맞는 품목 할인 금액을 입력해주세요.'
                        : '품목 할인은 품목 금액 이하로 입력해주세요.'}
                    </Text>
                  ) : null}
                </View>
              </>
            ) : null}
          </Animated.View>
        );
      })}
      <Animated.View layout={ITEM_LAYOUT_TRANSITION}>
        <Pressable
          accessibilityRole="button"
          onPress={handlePressAdd}
          className={`rounded-12 h-[34px] items-center justify-center border ${canAddItem ? 'border-sky-30' : 'border-gray-2'}`}
        >
          <Text
            className={`text-label-1 font-medium ${canAddItem ? 'text-sky-80' : 'text-secondary'}`}
          >
            품목 추가하기
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}
