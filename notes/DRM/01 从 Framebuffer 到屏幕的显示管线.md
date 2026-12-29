---
demo: true
date: 2026-12-28
summary: 沿着 Plane、CRTC、Encoder 和 Connector 找到图像送往屏幕的路径。
---

## 从一张桌面图像出发

假设一个显示器要同时显示桌面和鼠标光标。桌面的像素存放在内存中，Framebuffer 描述图像格式、尺寸和内存布局。Plane 则选取一块图像，并描述它在屏幕上的位置。

```text
桌面 Framebuffer → 主 Plane   ┐
                              ├→ CRTC → Encoder → Connector → 屏幕
光标 Framebuffer → 光标 Plane ┘
```

## 哪个对象决定输出

CRTC 把分配给它的图层组织为输出画面，并关联显示模式。Encoder 表示输出编码环节，Connector 表示连接显示设备的接口。具体硬件可能还会经过桥接芯片。

## 只移动光标时

如果硬件支持独立光标图层，可以只修改光标 Plane 的位置，保持桌面图像不变。这样更容易看出图像内容和显示位置是两个不同的状态。

参阅 [Linux 内核文档 · Kernel Mode Setting](https://docs.kernel.org/gpu/drm-kms.html)。
