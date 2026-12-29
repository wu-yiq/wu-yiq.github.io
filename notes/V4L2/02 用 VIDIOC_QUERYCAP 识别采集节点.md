---
demo: true
date: 2026-12-24
summary: 打开视频设备后，怎样判断当前节点能否采集图像？
---

## 先确认打开的是哪个节点

同一个设备可能暴露多个视频节点。假设相机同时暴露图像采集节点和元数据节点，仅凭编号就可能把图像程序指向元数据接口。打开设备后，可以先调用 `VIDIOC_QUERYCAP`，读取 `v4l2_capability`。

## 选择正确的能力字段

如果 `capabilities` 含有 `V4L2_CAP_DEVICE_CAPS`，应当检查当前节点对应的 `device_caps`。否则，使用 `capabilities`。

```c
unsigned int caps = cap.capabilities;
if (caps & V4L2_CAP_DEVICE_CAPS)
    caps = cap.device_caps;

if (caps & V4L2_CAP_VIDEO_CAPTURE)
    puts("single-planar capture");
if (caps & V4L2_CAP_VIDEO_CAPTURE_MPLANE)
    puts("multi-planar capture");
```

## 下一步查什么

采集能力回答了节点用途。如果准备使用流式 I/O，还要检查 `V4L2_CAP_STREAMING`，再根据目标内存模式申请缓冲区。

参阅 [Linux 内核文档 · VIDIOC_QUERYCAP](https://docs.kernel.org/userspace-api/media/v4l/vidioc-querycap.html)。
