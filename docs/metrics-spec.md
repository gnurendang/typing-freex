# Typing FreeX Metrics Specification (§3.5)

## 1. Speed Metrics

### Net Words Per Minute (WPM)
Standard typing test metric normalized to 5 characters per word:
$$\text{WPM} = \frac{\text{Correct Characters} / 5}{\text{Elapsed Seconds} / 60}$$

### Raw Words Per Minute (Raw WPM)
Includes all keystrokes typed, whether correct or incorrect:
$$\text{Raw WPM} = \frac{\text{Total Characters Typed} / 5}{\text{Elapsed Seconds} / 60}$$

### Unit Conversions
- $\text{CPM (Characters Per Minute)} = \text{WPM} \times 5$
- $\text{KPH (Keystrokes Per Hour)} = \text{CPM} \times 60 = \text{WPM} \times 300$

## 2. Accuracy Metric
$$\text{Accuracy} = \frac{\text{Correct Characters}}{\text{Total Typed Characters}} \times 100\%$$
If no characters have been typed, accuracy defaults to 100.0%.

## 3. Consistency Metric
Calculated from the series of instantaneous WPM values sampled at 1-second intervals:
$$\mu = \frac{1}{N}\sum_{i=1}^N \text{WPM}_i$$
$$\sigma = \sqrt{\frac{1}{N}\sum_{i=1}^N (\text{WPM}_i - \mu)^2}$$
$$\text{CV} = \begin{cases} 0 & \text{if } \mu \le 0 \\ \frac{\sigma}{\mu} & \text{if } \mu > 0 \end{cases}$$
$$\text{Consistency} = \max\left(0, \min\left(100, \left(1 - \tanh\left(\text{CV} + \frac{\text{CV}^3}{3} + \frac{\text{CV}^5}{5}\right)\right) \times 100\%\right)\right)$$
When fewer than 3 full-second intervals exist, consistency is `null`. If $\mu \le 0$, consistency defaults to `100.0%` (matching `src/core/typing-engine/metrics/consistency.ts`).
