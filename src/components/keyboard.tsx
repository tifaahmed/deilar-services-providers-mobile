import { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentRef } from 'react'
import { Keyboard, KeyboardAvoidingView, ScrollView, TextInput, useWindowDimensions, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native'

type InputRef = ComponentRef<typeof TextInput>

/** Space left above the focused box, so its label stays visible. */
const ABOVE = 40

const Reveal = createContext<((input: InputRef | null) => void) | null>(null)

/** Gives a text box its ref and the handler that moves it up when tapped. */
export function useReveal() {
  const reveal = useContext(Reveal)
  const ref = useRef<InputRef>(null)
  return { ref, onReveal: () => reveal?.(ref.current) }
}

/** A ScrollView that moves the tapped text box to the top, so the keyboard never covers it. */
export function KeyboardScroll({ children, contentContainerStyle, ...rest }: ScrollViewProps) {
  const { height } = useWindowDimensions()
  const box = useRef<ComponentRef<typeof View>>(null)
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)
  const offset = useRef(0)
  const focused = useRef<InputRef | null>(null)
  const [room, setRoom] = useState(false)

  const move = useCallback(() => {
    // after the keyboard and the extra space have been laid out
    setTimeout(() => {
      const input = focused.current
      if (!input?.isFocused()) return
      box.current?.measureInWindow((_x, top) => {
        input.measureInWindow((_ix, inputTop) => {
          scroll.current?.scrollTo({ y: Math.max(0, offset.current + inputTop - top - ABOVE), animated: true })
        })
      })
    }, 120)
  }, [])

  const reveal = useCallback((input: InputRef | null) => {
    focused.current = input
    setRoom(true)
    move()
  }, [move])

  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', move)
    const hidden = Keyboard.addListener('keyboardDidHide', () => setRoom(false))
    return () => { shown.remove(); hidden.remove() }
  }, [move])

  return (
    <Reveal.Provider value={reveal}>
      <View ref={box} collapsable={false} style={{ flex: 1 }}>
        <ScrollView {...rest} ref={scroll} contentContainerStyle={contentContainerStyle} scrollEventThrottle={16}
          onScroll={(e) => { offset.current = e.nativeEvent.contentOffset.y; rest.onScroll?.(e) }}>
          {children}
          {/* lets even the last box travel to the top */}
          {room ? <View style={{ height: height * 0.5 }} /> : null}
        </ScrollView>
      </View>
    </Reveal.Provider>
  )
}

/** Lifts whatever is inside (a screen with its footer, or a bottom sheet) above the keyboard. */
export function KeyboardLift({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <KeyboardAvoidingView behavior="padding" style={[{ flex: 1 }, style]}>{children}</KeyboardAvoidingView>
}

/** For a bottom sheet in a Modal: lifts it above the keyboard and leaves the screen behind it where it is. */
export function KeyboardSheet({ children }: { children: React.ReactNode }) {
  return <Reveal.Provider value={null}><KeyboardLift>{children}</KeyboardLift></Reveal.Provider>
}
