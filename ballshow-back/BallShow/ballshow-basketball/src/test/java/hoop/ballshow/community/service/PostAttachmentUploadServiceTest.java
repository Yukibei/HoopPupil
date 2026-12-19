package hoop.ballshow.community.service;

import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.storage.StorageService;
import hoop.ballshow.community.domain.BballFileRecord;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.nio.charset.StandardCharsets;
import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PostAttachmentUploadServiceTest
{
    @Mock
    private StorageService storageService;

    @Mock
    private IBballFileRecordService bballFileRecordService;

    @InjectMocks
    private PostAttachmentUploadService service;

    @AfterEach
    void tearDown()
    {
        SecurityContextHolder.clearContext();
    }

    @Test
    void uploadAttachment_shouldPersistFileRecordAfterUpload()
    {
        mockLoginUser(88L, "tester");
        MockMultipartFile file = new MockMultipartFile(
            "file",
            "court.webp",
            "image/webp",
            "image-content".getBytes(StandardCharsets.UTF_8)
        );
        when(storageService.upload(any(), anyString(), anyString()))
            .thenReturn("/profile/community/post/image/2026/03/18/UP0001.webp");
        when(storageService.getStorageType()).thenReturn("local");
        when(bballFileRecordService.insertBballFileRecord(any(BballFileRecord.class))).thenReturn(1);

        BballFileRecord result = service.uploadAttachment(file);

        assertNotNull(result);
        assertEquals("court.webp", result.getFileName());
        assertEquals("image", result.getFileType());
        assertEquals(Long.valueOf(88L), result.getUploaderId());
        assertEquals("/profile/community/post/image/2026/03/18/UP0001.webp", result.getUrl());
        assertEquals("/profile/community/post/image/2026/03/18/UP0001.webp", result.getThumbnailUrl());
        ArgumentCaptor<BballFileRecord> captor = ArgumentCaptor.forClass(BballFileRecord.class);
        verify(bballFileRecordService).insertBballFileRecord(captor.capture());
        assertTrue(captor.getValue().getFileKey().startsWith("community/post/image/"));
    }

    @Test
    void uploadAttachment_shouldRejectUnsupportedFile()
    {
        MockMultipartFile file = new MockMultipartFile(
            "file",
            "script.exe",
            "application/octet-stream",
            "bad".getBytes(StandardCharsets.UTF_8)
        );

        assertThrows(ServiceException.class, () -> service.uploadAttachment(file));

        verifyNoInteractions(storageService, bballFileRecordService);
    }

    private void mockLoginUser(Long userId, String username)
    {
        SysUser user = new SysUser();
        user.setUserId(userId);
        user.setUserName(username);
        user.setPassword("pwd");
        LoginUser loginUser = new LoginUser(userId, 1L, user, Collections.emptySet());
        UsernamePasswordAuthenticationToken authentication =
            new UsernamePasswordAuthenticationToken(loginUser, null, Collections.emptyList());
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }
}
